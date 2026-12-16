import { NextResponse } from "next/server";
import { z } from "zod";
import { getStaffEmail } from "@/lib/server/staff-auth";
import { resolveReturnRequest } from "@/lib/server/returns-graph";
import { isSupabaseConfigured, supabaseRequest } from "@/lib/server/supabase";
import { readJsonBody } from "@/lib/server/http";

const DecisionInput = z.object({
  decision: z.enum(["approved", "rejected"]),
  note: z.string().trim().max(1000).default(""),
});

type ExistingRequest = {
  id: string;
  status: "pending" | "approved" | "rejected";
};

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const staffEmail = await getStaffEmail();
    if (!staffEmail) {
      return NextResponse.json({ error: "Staff sign-in is required." }, { status: 401 });
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
    }

    const { id } = await context.params;
    if (!z.string().uuid().safeParse(id).success) {
      return NextResponse.json({ error: "Return request was not found." }, { status: 404 });
    }

    const jsonResult = await readJsonBody(request);
    if (!jsonResult.ok) return jsonResult.response;
    const body = jsonResult.body;
    const parsedBody = DecisionInput.safeParse(body);
    if (!parsedBody.success) {
      return NextResponse.json(
        { error: "Choose approve or reject and provide a note of at most 1,000 characters." },
        { status: 400 },
      );
    }

    const [existing] = await supabaseRequest<ExistingRequest[]>(
      `return_requests?select=id,status&id=eq.${id}&limit=1`,
    );
    if (!existing) {
      return NextResponse.json({ error: "Return request was not found." }, { status: 404 });
    }
    if (existing.status !== "pending") {
      if (existing.status === parsedBody.data.decision) {
        return NextResponse.json({ id, status: existing.status });
      }
      return NextResponse.json(
        { error: "This return request has already been resolved." },
        { status: 409 },
      );
    }

    await resolveReturnRequest(id, {
      decision: parsedBody.data.decision,
      reviewerEmail: staffEmail,
      reviewNote: parsedBody.data.note,
    });
    return NextResponse.json({ id, status: parsedBody.data.decision });
  } catch (error) {
    console.error("Could not resolve return request.", error);
    return NextResponse.json(
      { error: "Could not resolve the return request. Refresh the queue and try again." },
      { status: 502 },
    );
  }
}

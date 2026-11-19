import "server-only";
import { normalizeEmail, normalizeOrderNumber } from "./validation";

import {
  Command,
  END,
  START,
  StateGraph,
  StateSchema,
  interrupt,
} from "@langchain/langgraph";
import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import { z } from "zod";
import { supabaseRequest } from "@/lib/server/supabase";

const ReturnItemSchema = z.object({
  productName: z.string(),
  quantity: z.number().int().positive(),
  unitPrice: z.number().nonnegative(),
});

const DecisionSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  reviewerEmail: z.string().email(),
  reviewNote: z.string().max(1000),
});

const ReturnState = new StateSchema({
  requestId: z.string().uuid(),
  orderNumber: z.string(),
  email: z.string().email(),
  reason: z.string(),
  matched: z.boolean().default(false),
  orderStatus: z.string().nullable().default(null),
  items: z.array(ReturnItemSchema).default([]),
  decision: z.enum(["approved", "rejected"]).nullable().default(null),
  reviewerEmail: z.string().email().nullable().default(null),
  reviewNote: z.string().nullable().default(null),
});

type ReturnStateType = typeof ReturnState.State;

let graphPromise: ReturnType<typeof createGraph> | undefined;

async function createGraph() {
  const connectionString = process.env.LANGGRAPH_DATABASE_URL;
  if (!connectionString) {
    throw new Error("LANGGRAPH_DATABASE_URL is required for durable return approvals.");
  }

  const checkpointer = PostgresSaver.fromConnString(connectionString, {
    schema: "langgraph_checkpoints",
  });
  await checkpointer.setup();

  return new StateGraph(ReturnState)
    .addNode("verifyOrder", async (state: ReturnStateType) => {
      const [request] = await supabaseRequest<
        {
          request_id: string;
          order_status: string;
          items: { productName: string; quantity: number; unitPrice: number }[];
        }[]
      >("rpc/create_return_request", {
        method: "POST",
        body: JSON.stringify({
          p_request_id: state.requestId,
          p_order_number: normalizeOrderNumber(state.orderNumber),
          p_customer_email: normalizeEmail(state.email),
          p_reason: state.reason.trim(),
        }),
      });

      if (!request) return { matched: false };
      return {
        matched: true,
        orderStatus: request.order_status,
        items: request.items,
      };
    })
    .addNode("staffReview", (state: ReturnStateType) => {
      const response: unknown = interrupt({
        requestId: state.requestId,
        orderNumber: state.orderNumber,
        customerEmail: state.email,
        orderStatus: state.orderStatus,
        items: state.items,
        reason: state.reason,
      });
      const decision = DecisionSchema.parse(response);
      return decision;
    })
    .addNode("recordDecision", async (state: ReturnStateType) => {
      if (!state.decision || !state.reviewerEmail) {
        throw new Error("A staff decision is required to resolve the return request.");
      }

      await supabaseRequest<boolean>("rpc/resolve_return_request", {
        method: "POST",
        body: JSON.stringify({
          p_request_id: state.requestId,
          p_decision: state.decision,
          p_reviewer_email: state.reviewerEmail,
          p_review_note: state.reviewNote,
        }),
      });
      return {};
    })
    .addEdge(START, "verifyOrder")
    .addConditionalEdges("verifyOrder", (state) => (state.matched ? "staffReview" : END))
    .addEdge("staffReview", "recordDecision")
    .addEdge("recordDecision", END)
    .compile({ checkpointer });
}

export async function getReturnGraph() {
  if (!graphPromise) {
    graphPromise = createGraph().catch((error: unknown) => {
      graphPromise = undefined;
      throw error;
    });
  }
  return graphPromise;
}

export async function submitReturnRequest(input: {
  requestId: string;
  orderNumber: string;
  email: string;
  reason: string;
}) {
  const graph = await getReturnGraph();
  return graph.invoke(input, {
    configurable: { thread_id: input.requestId },
  });
}

export async function resolveReturnRequest(
  requestId: string,
  decision: z.infer<typeof DecisionSchema>,
) {
  const graph = await getReturnGraph();
  return graph.invoke(new Command({ resume: decision }), {
    configurable: { thread_id: requestId },
  });
}

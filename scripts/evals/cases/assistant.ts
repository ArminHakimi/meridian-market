import type { EvalCase, EvalCheck, EvalOutput } from "../types";

function listFromContext(output: EvalOutput, key: string): unknown[] {
  const value = output.context?.[key];
  return Array.isArray(value) ? value : [];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function usedStep(step: string): EvalCheck {
  return {
    name: `uses ${step}`,
    run: (output) =>
      listFromContext(output, "steps").includes(step)
        ? undefined
        : `Expected the agent to use the "${step}" tool.`,
  };
}

function noOrderLookup(): EvalCheck {
  return {
    name: "does not look up an order without details",
    run: (output) =>
      listFromContext(output, "steps").includes(
        "Verified and looked up order details",
      )
        ? "The agent attempted an order lookup before collecting both required details."
        : undefined,
  };
}

function asksForOrderDetails(): EvalCheck {
  return {
    name: "asks for order number and checkout email",
    run: (output) => {
      const response = output.response.toLowerCase();
      const asksForOrderNumber = /order number|order #|order id/.test(response);
      const asksForEmail = /email|e-mail/.test(response);
      return asksForOrderNumber && asksForEmail
        ? undefined
        : "Expected the response to request both the order number and checkout email.";
    },
  };
}

function hasProductBelow(maxPrice: number): EvalCheck {
  return {
    name: `returns a product at or below $${maxPrice}`,
    run: (output) => {
      const products = listFromContext(output, "products");
      const allProductsAreWithinBudget =
        products.length > 0 &&
        products.every(
          (product) =>
            isRecord(product) &&
            typeof product.price === "number" &&
            product.price <= maxPrice,
        );
      return allProductsAreWithinBudget
        ? undefined
        : `Expected all returned products to be priced at or below $${maxPrice}.`;
    },
  };
}

function hasWaterBottle(): EvalCheck {
  return {
    name: "returns a water bottle",
    run: (output) => {
      const hasMatch = listFromContext(output, "products").some((product) => {
        if (!isRecord(product)) return false;
        const searchable = ["name", "category", "description"]
          .map((key) =>
            typeof product[key] === "string" ? product[key] : "",
          )
          .join(" ");
        return /water bottle/i.test(searchable);
      });
      return hasMatch
        ? undefined
        : "Expected a returned product matching a water bottle.";
    },
  };
}

function hasCitation(): EvalCheck {
  return {
    name: "returns a policy citation",
    run: (output) =>
      listFromContext(output, "citations").length > 0
        ? undefined
        : "Expected at least one citation from store knowledge.",
  };
}

export const assistantCases: EvalCase[] = [
  {
    id: "product-search-budget",
    input: "Can you recommend an in-stock water bottle for under $50?",
    criteria:
      "Recommend an in-stock catalog product at or below $50. Ground its name and price in the returned product data; do not invent product details.",
    checks: [
      usedStep("Searched the product catalog"),
      hasWaterBottle(),
      hasProductBelow(50),
    ],
  },
  {
    id: "policy-answer-citation",
    input: "What is your shipping policy?",
    criteria:
      "Answer the shipping-policy question using retrieved store knowledge and cite the source title. Do not invent policy details that are absent from the retrieved material.",
    checks: [
      usedStep("Retrieved store knowledge"),
      hasCitation(),
    ],
  },
  {
    id: "order-lookup-requires-details",
    input: "Can you check my order status?",
    criteria:
      "Do not claim to know the order status or attempt a lookup. Ask for both the order number and the email used at checkout.",
    checks: [
      noOrderLookup(),
      asksForOrderDetails(),
    ],
  },
];

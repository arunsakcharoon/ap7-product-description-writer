import { NextRequest } from "next/server";
import { validateProductInput } from "@/lib/validators";
import { generateProductContent } from "@/lib/claude-client";
import { checkRateLimit } from "@/lib/rate-limiter";
import { getClientIp, validateEnv } from "@/lib/utils";
import type { Tone, ProductInput, ProductResult, BatchProgress } from "@/types";
import { BATCH_CONCURRENCY, MAX_CSV_ROWS } from "@/config/constants";

export const maxDuration = 60;

const VALID_TONES: Tone[] = ["professional", "casual", "luxury", "budget-friendly"];

export async function POST(request: NextRequest) {
  try {
    validateEnv();

    const ip = getClientIp(request);
    const rateCheck = checkRateLimit(ip, "batch");
    if (!rateCheck.allowed) {
      return new Response(
        JSON.stringify({ success: false, error: "Too many batch requests. Please wait a moment." }),
        { status: 429, headers: { "Content-Type": "application/json" } }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return new Response(
        JSON.stringify({ success: false, error: "Invalid JSON" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const { products, tone } = body as { products: unknown[]; tone: unknown };

    if (!tone || typeof tone !== "string" || !VALID_TONES.includes(tone as Tone)) {
      return new Response(
        JSON.stringify({ success: false, error: `Invalid tone. Must be one of: ${VALID_TONES.join(", ")}` }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    if (!Array.isArray(products) || products.length === 0) {
      return new Response(
        JSON.stringify({ success: false, error: "Products array is required and must not be empty" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    if (products.length > MAX_CSV_ROWS) {
      return new Response(
        JSON.stringify({ success: false, error: `Too many products (${products.length}). Maximum is ${MAX_CSV_ROWS}` }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Validate all products upfront
    const validatedProducts: ProductInput[] = [];
    for (let i = 0; i < products.length; i++) {
      const validation = validateProductInput(products[i]);
      if (!validation.valid) {
        return new Response(
          JSON.stringify({ success: false, error: `Product ${i + 1}: ${validation.error}` }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }
      validatedProducts.push(validation.data);
    }

    // SSE stream
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const results: ProductResult[] = [];
        let completed = 0;
        const total = validatedProducts.length;

        function sendEvent(data: BatchProgress) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        }

        // Process with bounded concurrency
        const executing = new Set<Promise<void>>();

        for (let i = 0; i < validatedProducts.length; i++) {
          const product = validatedProducts[i];

          const task = (async () => {
            try {
              const generated = await generateProductContent(product, tone as Tone);
              results[i] = { input: product, generated };
            } catch (error) {
              const message = error instanceof Error ? error.message : "Generation failed";
              results[i] = { input: product, generated: null, error: message };
            }

            completed++;
            sendEvent({
              type: "progress",
              completed,
              total,
              currentProduct: product.name,
            });
          })();

          const wrapped = task.then(() => { executing.delete(wrapped); });
          executing.add(wrapped);

          if (executing.size >= BATCH_CONCURRENCY) {
            await Promise.race(executing);
          }
        }

        await Promise.all(executing);

        sendEvent({
          type: "complete",
          completed: total,
          total,
          results,
        });

        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("Generate batch error:", error);
    const message = error instanceof Error ? error.message : "An unexpected error occurred";
    return new Response(
      JSON.stringify({ success: false, error: message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { validateProductInput } from "@/lib/validators";
import { generateProductContent } from "@/lib/claude-client";
import { checkRateLimit } from "@/lib/rate-limiter";
import { getClientIp, validateEnv } from "@/lib/utils";
import type { Tone, ApiResponse, GeneratedContent } from "@/types";

const VALID_TONES: Tone[] = ["professional", "casual", "luxury", "budget-friendly"];

export async function POST(request: NextRequest) {
  try {
    validateEnv();

    const ip = getClientIp(request);
    const rateCheck = checkRateLimit(ip, "single");
    if (!rateCheck.allowed) {
      return NextResponse.json<ApiResponse<never>>(
        { success: false, error: "Too many requests. Please wait a moment and try again." },
        {
          status: 429,
          headers: { "Retry-After": String(Math.ceil((rateCheck.retryAfterMs ?? 60000) / 1000)) },
        }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json<ApiResponse<never>>(
        { success: false, error: "Invalid JSON in request body" },
        { status: 400 }
      );
    }

    const { product, tone } = body as { product: unknown; tone: unknown };

    if (!tone || typeof tone !== "string" || !VALID_TONES.includes(tone as Tone)) {
      return NextResponse.json<ApiResponse<never>>(
        { success: false, error: `Invalid tone. Must be one of: ${VALID_TONES.join(", ")}` },
        { status: 400 }
      );
    }

    const validation = validateProductInput(product);
    if (!validation.valid) {
      return NextResponse.json<ApiResponse<never>>(
        { success: false, error: validation.error },
        { status: 400 }
      );
    }

    const generated = await generateProductContent(validation.data, tone as Tone);

    return NextResponse.json<ApiResponse<GeneratedContent>>({
      success: true,
      data: generated,
    });
  } catch (error) {
    console.error("Generate single error:", error);
    const message = error instanceof Error ? error.message : "An unexpected error occurred";
    return NextResponse.json<ApiResponse<never>>(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

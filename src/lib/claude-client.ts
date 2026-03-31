import Anthropic from "@anthropic-ai/sdk";
import type { ProductInput, GeneratedContent, Tone } from "@/types";
import { buildSystemPrompt } from "@/config/prompts";

const anthropic = new Anthropic();

function buildUserMessage(product: ProductInput): string {
  let message = `Product Name: ${product.name}
Category: ${product.category}
Key Features: ${product.features}`;

  if (product.targetCustomer) {
    message += `\nTarget Customer: ${product.targetCustomer}`;
  }

  return message;
}

function parseGeneratedContent(text: string): GeneratedContent {
  // Strip markdown code fences if present
  const cleaned = text.replace(/^```(?:json)?\s*\n?/m, "").replace(/\n?```\s*$/m, "").trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error("AI returned invalid JSON. Please try again.");
  }

  const obj = parsed as Record<string, unknown>;

  if (typeof obj.seoTitle !== "string") {
    throw new Error("Missing or invalid seoTitle in AI response");
  }
  if (typeof obj.description !== "string") {
    throw new Error("Missing or invalid description in AI response");
  }
  if (!Array.isArray(obj.featureBullets) || obj.featureBullets.length < 1) {
    throw new Error("Missing or invalid featureBullets in AI response");
  }
  if (!Array.isArray(obj.seoKeywords) || obj.seoKeywords.length < 1) {
    throw new Error("Missing or invalid seoKeywords in AI response");
  }

  return {
    seoTitle: obj.seoTitle,
    description: obj.description,
    featureBullets: obj.featureBullets.map(String).slice(0, 5),
    seoKeywords: obj.seoKeywords.map(String).slice(0, 10),
  };
}

export async function generateProductContent(
  product: ProductInput,
  tone: Tone
): Promise<GeneratedContent> {
  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1024,
    system: buildSystemPrompt(tone),
    messages: [
      {
        role: "user",
        content: buildUserMessage(product),
      },
    ],
  });

  const textBlock = response.content.find((block) => block.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("No text response from AI");
  }

  return parseGeneratedContent(textBlock.text);
}

// Server-only AI configuration. Keys live in server env vars only.
import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";

export class AiNotConfiguredError extends Error {
  status = 503;
  constructor(message: string) {
    super(message);
    this.name = "AiNotConfiguredError";
  }
}

export type AiProvider = "openai" | "anthropic";

export function aiProvider(): AiProvider {
  const p = (process.env.AI_PROVIDER ?? "openai").toLowerCase();
  return p === "anthropic" ? "anthropic" : "openai";
}

export function aiModelId(): string {
  return process.env.AI_MODEL || (aiProvider() === "anthropic" ? "claude-sonnet-4-5" : "gpt-4o-mini");
}

export function isAiConfigured(): boolean {
  return aiProvider() === "anthropic"
    ? Boolean(process.env.ANTHROPIC_API_KEY)
    : Boolean(process.env.OPENAI_API_KEY);
}

/** Returns the configured language model, or throws a clear configuration error. Never falls back to fake output. */
export function getLanguageModel(): LanguageModel {
  if (aiProvider() === "anthropic") {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new AiNotConfiguredError(
        "AI is not configured: set ANTHROPIC_API_KEY (and AI_PROVIDER=anthropic) in .env.local. See README.md.",
      );
    }
    return createAnthropic({ apiKey })(aiModelId());
  }
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new AiNotConfiguredError(
      "AI is not configured: set OPENAI_API_KEY and AI_MODEL in .env.local. See README.md.",
    );
  }
  const baseURL = process.env.AI_BASE_URL || undefined;
  return createOpenAI({ apiKey, ...(baseURL ? { baseURL } : {}) })(aiModelId());
}

export function aiErrorResponse(err: unknown): { status: number; message: string } {
  if (err instanceof AiNotConfiguredError) return { status: 503, message: err.message };
  const message = err instanceof Error ? err.message : "AI request failed.";
  // Provider auth/rate errors surface as-is so the user can act on them.
  return { status: 502, message: `AI provider error: ${message}` };
}

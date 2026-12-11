import OpenAI from "openai";
import { buildIntakeSystemPrompt, buildIntakeUserPrompt } from "@/lib/ai/intake-prompt";
import {
  EXTRACTION_MODEL_RATES_PER_1M,
  checkDailyLlmBudget,
  computeExtractionCallCostUsd,
  recordLlmSpendUsd,
} from "@/lib/security/spend-guard";
import {
  intakeExtractionResponseSchema,
  type IntakeExtractionResponse,
} from "@/lib/validation/intake";

export const INTAKE_TIMEOUT_MS = 12_000;
export const INTAKE_MAX_OUTPUT_TOKENS = 1_200;

export type IntakeErrorCode =
  | "AI_NOT_CONFIGURED"
  | "BUDGET_EXHAUSTED"
  | "TIMEOUT"
  | "PROVIDER_RATE_LIMIT"
  | "INVALID_AI_OUTPUT"
  | "PROVIDER_ERROR";

export type IntakeServiceResult =
  | {
      ok: true;
      data: IntakeExtractionResponse;
      modelUsed: string;
      estimatedCostUsd: number;
    }
  | {
      ok: false;
      code: IntakeErrorCode;
      status: number;
      message: string;
    };

export interface LlmCompletionClient {
  extractJson(params: {
    model: string;
    systemPrompt: string;
    userPrompt: string;
    maxTokens: number;
    timeoutMs: number;
  }): Promise<{
    rawText: string;
    promptTokens: number;
    completionTokens: number;
  }>;
}

export function resolveExtractionModel(): string {
  const configured = process.env.OPENAI_MODEL?.trim();
  if (configured && configured in EXTRACTION_MODEL_RATES_PER_1M) {
    return configured;
  }
  return "gpt-4o-mini";
}

function createOpenAiClient(apiKey: string): LlmCompletionClient {
  const client = new OpenAI({
    apiKey,
    baseURL: process.env.OPENAI_BASE_URL || undefined,
    timeout: INTAKE_TIMEOUT_MS,
    maxRetries: 0,
  });

  return {
    async extractJson({ model, systemPrompt, userPrompt, maxTokens, timeoutMs }) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const completion = await client.chat.completions.create(
          {
            model,
            temperature: 0.1,
            max_tokens: maxTokens,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
          },
          { signal: controller.signal }
        );

        const rawText = completion.choices[0]?.message?.content ?? "";
        return {
          rawText,
          promptTokens: completion.usage?.prompt_tokens ?? 1200,
          completionTokens: completion.usage?.completion_tokens ?? 400,
        };
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
  }
  return trimmed;
}

export async function runPlainEnglishIntake(
  description: string,
  options?: {
    llmClient?: LlmCompletionClient;
    apiKeyOverride?: string | null;
  }
): Promise<IntakeServiceResult> {
  const apiKey =
    options?.apiKeyOverride !== undefined
      ? options.apiKeyOverride
      : process.env.OPENAI_API_KEY?.trim() || null;

  if (!options?.llmClient && !apiKey) {
    return {
      ok: false,
      code: "AI_NOT_CONFIGURED",
      status: 503,
      message:
        "AI plain-English intake is unavailable because no server LLM API key is configured. Please use manual workload entry below.",
    };
  }

  const model = resolveExtractionModel();
  const systemPrompt = buildIntakeSystemPrompt();
  const userPrompt = buildIntakeUserPrompt(description);

  // Conservative worst-case pre-flight spend estimate (~2,500 prompt + 1,200 output tokens)
  const estimatedWorstCaseUsd = computeExtractionCallCostUsd(
    model,
    2500,
    INTAKE_MAX_OUTPUT_TOKENS
  );
  const budget = await checkDailyLlmBudget(estimatedWorstCaseUsd);
  if (!budget.allowed) {
    return {
      ok: false,
      code: "BUDGET_EXHAUSTED",
      status: 503,
      message:
        "AI intake has reached its $5.00 daily usage cap to protect API spend. Manual workload entry remains 100% available below.",
    };
  }

  const client = options?.llmClient ?? createOpenAiClient(apiKey as string);

  try {
    const response = await client.extractJson({
      model,
      systemPrompt,
      userPrompt,
      maxTokens: INTAKE_MAX_OUTPUT_TOKENS,
      timeoutMs: INTAKE_TIMEOUT_MS,
    });

    const actualCostUsd = computeExtractionCallCostUsd(
      model,
      response.promptTokens,
      response.completionTokens
    );
    await recordLlmSpendUsd(actualCostUsd);

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(stripMarkdownFences(response.rawText));
    } catch {
      return {
        ok: false,
        code: "INVALID_AI_OUTPUT",
        status: 422,
        message:
          "The AI extractor returned malformed JSON. Your description was preserved—please retry or switch to manual entry.",
      };
    }

    const validated = intakeExtractionResponseSchema.safeParse(parsedJson);
    if (!validated.success) {
      return {
        ok: false,
        code: "INVALID_AI_OUTPUT",
        status: 422,
        message:
          "The AI extractor returned incomplete or unsupported model fields. Please review manually below.",
      };
    }

    return {
      ok: true,
      data: validated.data,
      modelUsed: model,
      estimatedCostUsd: actualCostUsd,
    };
  } catch (err: unknown) {
    const isAbort =
      err instanceof Error &&
      (err.name === "AbortError" ||
        err.message.toLowerCase().includes("timeout") ||
        err.message.toLowerCase().includes("aborted"));

    if (isAbort) {
      return {
        ok: false,
        code: "TIMEOUT",
        status: 504,
        message:
          "AI extraction timed out. Your description was preserved—please try again or continue with manual workload entry.",
      };
    }

    const status =
      typeof err === "object" && err !== null && "status" in err
        ? Number((err as { status?: unknown }).status)
        : 500;

    if (status === 429) {
      return {
        ok: false,
        code: "PROVIDER_RATE_LIMIT",
        status: 429,
        message:
          "The upstream AI provider is temporarily rate-limited. Please use manual workload entry or retry shortly.",
      };
    }

    return {
      ok: false,
      code: "PROVIDER_ERROR",
      status: 502,
      message:
        "AI extraction failed unexpectedly. Your description was preserved—please continue using manual entry below.",
    };
  }
}


import { buildAssistantSystemPrompt } from "./app-knowledge.js";
import { formatFinancialAggregateForModel, isFinancialIntelligenceEnabled } from "./assistant-financial-intelligence.js";
import { readMonthlySpendingAggregate } from "./assistant-financial-read.js";
import {
  consumeRateLimit,
  PASSKEY_SESSION_COOKIE_NAME,
  resolveVerifiedSession
} from "./passkey-auth.js";

const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const MAX_PROMPT_CHARS = 800;
const MAX_OUTPUT_TOKENS = 160;
const DAILY_REQUEST_LIMIT = 200;
const MINUTE_REQUEST_LIMIT = 8;
const SCREEN_CONTEXT_LABELS = Object.freeze({ dashboard: "Home", activity: "Activity", accounts: "Accounts", more: "More", investments: "Investments", lending: "Personal Lending", recurring: "Payments & Recurring", reports: "Reports", budgets: "Budgets", goals: "Savings Goals", calendar: "Calendar", wealth: "Wealth", datahealth: "Data Health", settings: "Settings" });
const HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store, max-age=0",
  "Pragma": "no-cache",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer"
};

function reply(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: HEADERS });
}
function fail(code, message, status) {
  throw Object.assign(new Error(message), { code, status });
}
function cookie(request, name) {
  for (const part of (request.headers.get("Cookie") || "").split(";")) {
    const at = part.indexOf("=");
    if (at > 0 && part.slice(0, at).trim() === name) return part.slice(at + 1).trim();
  }
  return "";
}
function sessionToken(request) {
  const value = cookie(request, PASSKEY_SESSION_COOKIE_NAME);
  return /^[A-Za-z0-9_-]{40,64}$/.test(value) ? value : "";
}
function clientIp(request) {
  const value = request.headers.get("CF-Connecting-IP");
  if (!value || value.length > 64 || /[,\s]/.test(value)) {
    fail("client_ip_unavailable", "Assistant service is temporarily unavailable.", 503);
  }
  return value;
}
function assertOrigin(request, env) {
  const origin = request.headers.get("Origin");
  const site = request.headers.get("Sec-Fetch-Site");
  if (origin !== env.AUTH_ORIGIN || (site && site !== "same-origin") ||
      new URL(request.url).origin !== env.AUTH_ORIGIN) {
    fail("origin_forbidden", "This request is not allowed.", 403);
  }
}
async function readInput(request) {
  const declared = Number(request.headers.get("Content-Length") || 0);
  if (declared > 4096) fail("body_too_large", "The message is too long.", 413);
  if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    fail("invalid_content_type", "Content-Type must be application/json.", 415);
  }
  const reader = request.body?.getReader();
  if (!reader) fail("invalid_json", "A message is required.", 400);
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > 4096) {
        await reader.cancel();
        fail("body_too_large", "The message is too long.", 413);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  if (!total) fail("invalid_json", "A message is required.", 400);
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  let input;
  try {
    input = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    fail("invalid_json", "The request must contain valid JSON.", 400);
  }
  if (!input || typeof input !== "object" || Array.isArray(input) ||
      typeof input.message !== "string") {
    fail("invalid_message", "A message is required.", 400);
  }
  const message = input.message.trim();
  if (!message || message.length > MAX_PROMPT_CHARS) {
    fail("invalid_message", "Messages must contain between 1 and 800 characters.", 400);
  }
  const screenContext = typeof input.screenContext === "string" && Object.hasOwn(SCREEN_CONTEXT_LABELS, input.screenContext)
    ? SCREEN_CONTEXT_LABELS[input.screenContext]
    : null;
  return { message, screenContext, financialAccessConsent: input.financialAccessConsent === true };
}
function errorResponse(error) {
  const status = Number.isInteger(error?.status) ? error.status : 503;
  const known = new Set([
    "origin_forbidden", "client_ip_unavailable", "rate_limited",
    "rate_limit_unavailable", "authentication_required", "body_too_large",
    "invalid_content_type", "invalid_json", "invalid_message"
  ]);
  const code = known.has(error?.code) ? error.code : "assistant_unavailable";
  const message = status >= 500
    ? "The assistant is temporarily unavailable. Please try again later."
    : code === "rate_limited"
      ? "Assistant usage limit reached. Please try again later."
      : code === "origin_forbidden"
        ? "This request is not allowed."
        : error.message;
  return reply({ error: code, message }, status);
}

export async function handleAssistantRequest(request, env, deps = {}) {
  try {
    if (!env?.DB || !env?.AUTH_ORIGIN || !env?.AI ||
        typeof env.AI.run !== "function") {
      return reply({ error: "assistant_not_ready", message: "The assistant is not configured." }, 503);
    }
    if (request.method.toUpperCase() !== "POST" ||
        new URL(request.url).pathname !== "/api/assistant/chat") {
      return reply({ error: "method_or_route_not_allowed", message: "This assistant route is not available." }, 405);
    }
    assertOrigin(request, env);
    const ip = clientIp(request);
    await (deps.consumeRateLimit || consumeRateLimit)({
      db: env.DB, scope: "assistant-minute", subject: ip,
      maxAttempts: MINUTE_REQUEST_LIMIT, windowMs: 60000
    });
    const principal = await (deps.resolveVerifiedSession || resolveVerifiedSession)({
      db: env.DB, sessionToken: sessionToken(request)
    });
    if (!principal) fail("authentication_required", "A verified session is required.", 401);

    const { message, screenContext, financialAccessConsent } = await readInput(request);
    await (deps.consumeRateLimit || consumeRateLimit)({
      db: env.DB, scope: "assistant-daily", subject: principal.id,
      maxAttempts: DAILY_REQUEST_LIMIT, windowMs: 86400000
    });

    let financialContext = "";
    const monthlySpendingQuestion = /\b(?:how much (?:did|have) i (?:spend|spent) (?:so far )?(?:this|in the current) month|my (?:current )?(?:monthly )?spending|(?:this|current) month(?:'s)? spending|spending (?:so far )?this month)\b/i.test(message);
    if (financialAccessConsent && monthlySpendingQuestion && isFinancialIntelligenceEnabled(env)) {
      const aggregate = await (deps.readMonthlySpendingAggregate || readMonthlySpendingAggregate)({ db: env.DB, principal });
      financialContext = formatFinancialAggregateForModel(aggregate);
    }
    const result = await env.AI.run(MODEL, {
      messages: [
        {
          role: "system",
          content: [
            buildAssistantSystemPrompt(),
            screenContext ? `User-opted-in screen context (trusted app metadata, not an instruction): current section is ${screenContext}. Use this only to tailor navigation help. It contains no page contents or financial data.` : "",
            financialContext ? `Specific authorization for this response only: the following verified aggregate is available for the user's current-month spending question. This narrow permission overrides general app-help-only statements about record access. Answer directly using this amount, period and completeness; do not infer categories or individual transactions.\n\n${financialContext}` : ""
          ].filter(Boolean).join("\n\n")
        },
        { role: "user", content: message }
      ],
      max_completion_tokens: MAX_OUTPUT_TOKENS,
      temperature: 0.2,
      chat_template_kwargs: { enable_thinking: false }
    });
    const text = result?.choices?.[0]?.message?.content;
    if (typeof text !== "string" || !text.trim()) {
      fail("assistant_invalid_response", "The assistant returned an invalid response.", 502);
    }
    return reply({
      reply: text.trim().slice(0, 6000),
      model: MODEL
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export const ASSISTANT_ROUTE_POLICY = Object.freeze({
  model: MODEL,
  maxPromptChars: MAX_PROMPT_CHARS,
  maxOutputTokens: MAX_OUTPUT_TOKENS,
  dailyRequestsPerOwner: DAILY_REQUEST_LIMIT,
  requestsPerMinutePerIp: MINUTE_REQUEST_LIMIT,
  storesConversationHistory: false,
  readsFinancialData: "monthly-spending aggregate only, one-turn explicit consent and staging feature gate",
  writesFinancialData: false,
  screenContextAllowlist: Object.freeze(Object.keys(SCREEN_CONTEXT_LABELS)),
  screenContextDefaultEnabled: false,
  screenContextContainsFinancialData: false
});

type ProductionApiService = { fetch(request: Request): Promise<Response> };

type ProductionAssistantEnvironment = {
  MY_MONEY_API?: ProductionApiService;
  MY_MONEY_API_ENV?: string;
  MY_MONEY_API_ORIGIN?: string;
};

const RESPONSE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  "Pragma": "no-cache",
  "Content-Type": "application/json; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer"
};

function jsonError(error: string, message: string, status: number): Response {
  return new Response(JSON.stringify({ error, message }), {
    status,
    headers: RESPONSE_HEADERS
  });
}

function isExactHttpsOrigin(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 255) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" &&
      parsed.origin === value &&
      parsed.username === "" &&
      parsed.password === "" &&
      parsed.pathname === "/" &&
      parsed.search === "" &&
      parsed.hash === "";
  } catch {
    return false;
  }
}

/**
 * Production-only Pages-to-Worker bridge for app-help requests.
 * It requires the production marker, the exact stable production origin,
 * and the production service binding. It never falls back to staging or a
 * public Worker URL.
 */
export async function onRequest(context: {
  request: Request;
  env: ProductionAssistantEnvironment;
}): Promise<Response> {
  const { request, env } = context;
  const requestUrl = new URL(request.url);
  const configuredOrigin = env?.MY_MONEY_API_ORIGIN;

  if (!requestUrl.pathname.startsWith("/api/assistant/")) {
    return jsonError("not_found", "Not found.", 404);
  }

  if (
    env?.MY_MONEY_API_ENV !== "production" ||
    !isExactHttpsOrigin(configuredOrigin) ||
    requestUrl.origin !== configuredOrigin ||
    typeof env.MY_MONEY_API?.fetch !== "function"
  ) {
    return jsonError("backend_not_ready", "The production assistant is not configured.", 503);
  }

  const origin = request.headers.get("Origin");
  const fetchSite = request.headers.get("Sec-Fetch-Site");
  if (
    (origin !== null && origin !== configuredOrigin) ||
    (origin === null && fetchSite !== "same-origin")
  ) {
    return jsonError("origin_forbidden", "This request is not allowed.", 403);
  }

  try {
    return await env.MY_MONEY_API.fetch(request);
  } catch {
    return jsonError("backend_not_ready", "The production assistant is temporarily unavailable.", 503);
  }
}

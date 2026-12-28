export interface ProductionApiService {
  fetch(request: Request): Promise<Response>;
}

export interface ProductionApiEnvironment {
  MY_MONEY_API?: ProductionApiService;
  MY_MONEY_API_ENV?: string;
  MY_MONEY_API_ORIGIN?: string;
}

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  "Pragma": "no-cache",
  "Content-Type": "application/json; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer"
};

function unavailable(): Response {
  return new Response(JSON.stringify({
    error: "backend_not_ready",
    message: "The production API is not connected."
  }), { status: 503, headers: NO_STORE_HEADERS });
}

function forbidden(): Response {
  return new Response(JSON.stringify({
    error: "origin_forbidden",
    message: "This request is not allowed."
  }), { status: 403, headers: NO_STORE_HEADERS });
}

function exactHttpsOrigin(value: unknown): value is string {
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
 * Production-only Pages bridge. It forwards only from the exact configured
 * production origin and only through the explicitly configured production
 * service binding. It has no staging or public Worker URL fallback.
 */
export async function proxyToProductionApi(
  request: Request,
  env: ProductionApiEnvironment,
  allowedPathPrefix: "/auth/" | "/api/workspaces/"
): Promise<Response> {
  const requestUrl = new URL(request.url);
  const configuredOrigin = env?.MY_MONEY_API_ORIGIN;

  if (!requestUrl.pathname.startsWith(allowedPathPrefix)) {
    return new Response(JSON.stringify({
      error: "not_found",
      message: "Not found."
    }), { status: 404, headers: NO_STORE_HEADERS });
  }

  if (
    env?.MY_MONEY_API_ENV !== "production" ||
    !exactHttpsOrigin(configuredOrigin) ||
    requestUrl.origin !== configuredOrigin ||
    typeof env.MY_MONEY_API?.fetch !== "function"
  ) {
    return unavailable();
  }

  const origin = request.headers.get("Origin");
  const fetchSite = request.headers.get("Sec-Fetch-Site");
  if (
    (origin !== null && origin !== configuredOrigin) ||
    (origin === null && fetchSite !== "same-origin")
  ) {
    return forbidden();
  }

  try {
    return await env.MY_MONEY_API.fetch(request);
  } catch {
    return unavailable();
  }
}

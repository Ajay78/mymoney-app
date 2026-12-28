export interface StagingApiService {
  fetch(request: Request): Promise<Response>;
}

export interface StagingApiEnvironment {
  MY_MONEY_API?: StagingApiService;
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
    message: "The staging API is not connected."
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

const STAGING_PAGES_HOST = "mymoney-next-staging.pages.dev";

function isAllowedStagingPagesOrigin(requestUrl: URL, configuredOrigin: string): boolean {
  if (requestUrl.origin === configuredOrigin) return true;
  return requestUrl.protocol === "https:" &&
    requestUrl.port === "" &&
    requestUrl.hostname.endsWith("." + STAGING_PAGES_HOST);
}

/**
 * Pages-to-Worker bridge. It accepts the configured stable staging origin and
 * HTTPS preview hostnames scoped to this exact Pages project. Forwarding still
 * requires the explicit staging service binding; no public Worker URL or
 * production fallback is supported.
 */
export async function proxyToStagingApi(
  request: Request,
  env: StagingApiEnvironment,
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
    env?.MY_MONEY_API_ENV !== "staging" ||
    !exactHttpsOrigin(configuredOrigin) ||
    !isAllowedStagingPagesOrigin(requestUrl, configuredOrigin) ||
    typeof env.MY_MONEY_API?.fetch !== "function"
  ) {
    return unavailable();
  }

  const origin = request.headers.get("Origin");
  const fetchSite = request.headers.get("Sec-Fetch-Site");
  if (
    (origin !== null && origin !== requestUrl.origin) ||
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

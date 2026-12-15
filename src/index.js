const ALLOWED_ORIGIN = "https://ajay78.github.io";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (url.pathname === "/health" && request.method === "GET") {
      return Response.json(
        { ok: true, service: "mymoney-backup-api", status: "worker-script-active" },
        { headers: corsHeaders(origin) }
      );
    }

    if (url.pathname === "/db-check" && request.method === "GET") {
      try {
        const result = await env.DB.prepare("SELECT 1 AS connected").first();
        return Response.json(
          { ok: result?.connected === 1, database: "mymoney-db", binding: "DB" },
          { headers: corsHeaders(origin) }
        );
      } catch (error) {
        return Response.json(
          { ok: false, error: "Database binding check failed" },
          { status: 500, headers: corsHeaders(origin) }
        );
      }
    }

    return Response.json(
      { ok: false, error: "Not found" },
      { status: 404, headers: corsHeaders(origin) }
    );
  }
};

function corsHeaders(origin) {
  const allowed = origin === ALLOWED_ORIGIN;
  return {
    "Access-Control-Allow-Origin": allowed ? ALLOWED_ORIGIN : "null",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin",
    "Cache-Control": "no-store"
  };
}

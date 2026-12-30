import { handlePasskeyRequest } from "./passkey-routes.js";
import { handleWorkspaceRequest } from "./workspace-routes.js";
import { handleAssistantRequest } from "./assistant-routes.js";

const HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store, max-age=0",
  "Pragma": "no-cache",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer"
};

function notFound() {
  return new Response(JSON.stringify({
    error: "not_found",
    message: "Not found."
  }), { status: 404, headers: HEADERS });
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;

    if (path.startsWith("/auth/")) {
      return handlePasskeyRequest(request, env);
    }
    if (path.startsWith("/api/workspaces/")) {
      return handleWorkspaceRequest(request, env);
    }
    if (path === "/api/assistant/chat") {
      return handleAssistantRequest(request, env);
    }
    return notFound();
  }
};

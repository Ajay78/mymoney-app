const NOT_READY_BODY = JSON.stringify({
  error: "backend_not_ready",
  message: "My Money Next backend is not enabled yet."
});

export default {
  async fetch() {
    return new Response(NOT_READY_BODY, {
      status: 503,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store, max-age=0",
        "Pragma": "no-cache",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer"
      }
    });
  }
};

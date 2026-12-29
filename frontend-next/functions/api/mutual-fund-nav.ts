const AMFI_NAV_URL = "https://portal.amfiindia.com/spages/NAVAll.txt";

export const onRequestGet = async (): Promise<Response> => {
  try {
    const upstream = await fetch(AMFI_NAV_URL, {
      headers: { Accept: "text/plain" },
    });
    if (!upstream.ok) {
      return Response.json(
        { error: "The official AMFI NAV feed is temporarily unavailable." },
        { status: 502, headers: { "Cache-Control": "no-store" } },
      );
    }

    const body = await upstream.text();
    if (!body.startsWith("Scheme Code;") || !body.includes(";Net Asset Value;Date")) {
      return Response.json(
        { error: "AMFI returned an unexpected NAV feed." },
        { status: 502, headers: { "Cache-Control": "no-store" } },
      );
    }

    return new Response(body, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=300, s-maxage=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return Response.json(
      { error: "Could not reach the official AMFI NAV feed." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
};

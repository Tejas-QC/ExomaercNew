import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const endpoint = process.env.GRAPHQL_ENDPOINT;
  if (!endpoint) {
    return NextResponse.json({ errors: [{ message: "GraphQL API is not configured." }] }, { status: 503 });
  }

  // Only same-origin browser requests may use this cookie-authenticated proxy.
  const origin = request.headers.get("origin");
  const expectedOrigin = process.env.STOREFRONT_ORIGIN ?? request.nextUrl.origin;
  if (origin && origin !== expectedOrigin) {
    return NextResponse.json({ errors: [{ message: "Forbidden origin." }] }, { status: 403 });
  }

  const headers = new Headers();
  for (const name of ["content-type", "apollo-require-preflight"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const cookies = ["customerAccessToken", "customerRefreshToken"]
    .map((name) => request.cookies.get(name))
    .filter((cookie) => cookie !== undefined)
    .map(({ name, value }) => name + "=" + encodeURIComponent(value));
  if (cookies.length) headers.set("cookie", cookies.join("; "));

  try {
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers,
      body: await request.arrayBuffer(),
      cache: "no-store",
      redirect: "error",
    });
    const responseHeaders = new Headers({ "cache-control": "no-store" });
    const contentType = upstream.headers.get("content-type");
    if (contentType) responseHeaders.set("content-type", contentType);
    for (const cookie of upstream.headers.getSetCookie()) {
      if (/^customer(?:Access|Refresh)Token=/.test(cookie)) {
        responseHeaders.append("set-cookie", cookie);
      }
    }
    return new NextResponse(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return NextResponse.json({ errors: [{ message: "GraphQL API is unavailable." }] }, { status: 502 });
  }
}

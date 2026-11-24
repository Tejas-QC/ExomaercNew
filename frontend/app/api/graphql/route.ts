import { NextRequest, NextResponse } from "next/server";
import { copyCustomerCookies, customerCookieHeader } from "../../../lib/customerCookies";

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
  const cookies = customerCookieHeader(request);
  if (cookies) headers.set("cookie", cookies);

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
    copyCustomerCookies(upstream.headers, responseHeaders);
    return new NextResponse(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return NextResponse.json({ errors: [{ message: "GraphQL API is unavailable." }] }, { status: 502 });
  }
}

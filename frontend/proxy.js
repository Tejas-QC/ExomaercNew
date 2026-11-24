import { NextResponse } from "next/server";
import { copyCustomerCookies, customerCookieHeader } from "./lib/customerCookies";

export const config = {
  matcher: "/account",
};

export async function proxy(request) {
  const [view, ...otherViews] = request.nextUrl.searchParams.getAll("view");
  if (otherViews.length || (view !== "login" && view !== "register")) return NextResponse.next();

  const endpoint = process.env.GRAPHQL_ENDPOINT;
  const cookies = customerCookieHeader(request);
  if (!endpoint || !cookies) return NextResponse.next();

  const signal = AbortSignal.timeout(3000);
  function checkSession(query) {
    return fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: cookies },
      body: JSON.stringify({ query }),
      cache: "no-store",
      redirect: "error",
      signal,
    });
  }

  const redirectToAccount = NextResponse.redirect(new URL("/account", request.url), {
    headers: { "cache-control": "private, no-store" },
  });

  try {
    if (request.cookies.has("customerAccessToken")) {
      const response = await checkSession("query { customerMe { id } }");
      if (response.ok && (await response.json()).data?.customerMe?.id) return redirectToAccount;
    }

    if (request.cookies.has("customerRefreshToken")) {
      const response = await checkSession("mutation { customerRefresh }");
      if (response.ok && (await response.json()).data?.customerRefresh === true) {
        copyCustomerCookies(response.headers, redirectToAccount.headers);
        return redirectToAccount;
      }
    }
  } catch {
    // The account view can still restore the session when the API responds.
  }

  return NextResponse.next();
}

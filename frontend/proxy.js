import { NextResponse } from "next/server";
import { copyCustomerCookies, customerCookieHeader } from "./lib/customerCookies";

export const config = {
  matcher: ["/account", "/login", "/register"],
};

const legacyViews = new Map([
  ["login", "/login"],
  ["register", "/register"],
  ["forgot", "/forgot-password"],
  ["reset", "/reset-password"],
  ["verify", "/verify-email"],
]);

function redirectTo(request, pathname, queryKey) {
  const url = new URL(pathname, request.url);
  if (queryKey) {
    const values = request.nextUrl.searchParams.getAll(queryKey);
    if (values.length === 1) url.searchParams.set(queryKey, values[0]);
  }
  return NextResponse.redirect(url, { headers: { "cache-control": "private, no-store" } });
}

export async function proxy(request) {
  const cookies = customerCookieHeader(request);
  if (request.nextUrl.pathname === "/account") {
    const [view, ...otherViews] = request.nextUrl.searchParams.getAll("view");
    const legacyPath = otherViews.length === 0 ? legacyViews.get(view) : undefined;
    if (legacyPath) {
      const queryKey = view === "reset" || view === "verify" ? "token" : view === "login" ? "status" : undefined;
      return redirectTo(request, legacyPath, queryKey);
    }
    if (request.nextUrl.searchParams.has("status") || !cookies) return redirectTo(request, "/login", "status");
    return NextResponse.next();
  }

  const endpoint = process.env.GRAPHQL_ENDPOINT;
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

  const redirectToAccount = redirectTo(request, "/account");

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

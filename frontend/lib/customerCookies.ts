import type { NextRequest } from "next/server";

const customerCookieNames = ["customerAccessToken", "customerRefreshToken", "storeCartToken"];

export function customerCookieHeader(request: NextRequest) {
  return customerCookieNames.flatMap((name) => {
    const cookie = request.cookies.get(name);
    return cookie ? [name + "=" + encodeURIComponent(cookie.value)] : [];
  }).join("; ");
}

export function copyCustomerCookies(source: Headers, target: Headers) {
  for (const cookie of source.getSetCookie()) {
    if (customerCookieNames.some((name) => cookie.startsWith(name + "="))) {
      target.append("set-cookie", cookie);
    }
  }
}

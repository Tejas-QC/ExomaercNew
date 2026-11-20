import { NextRequest, NextResponse } from "next/server";

const GRAPHQL_ENDPOINT = process.env.NEXT_PUBLIC_GRAPHQL_ENDPOINT;
const REFRESH_WINDOW_SECONDS = 60;

const REFRESH_MUTATION = `
    mutation AdminRefreshToken {
        adminRefreshToken {
            success
        }
    }
`;

function isExpiringSoon(accessToken: string): boolean {
    try {
        const payload = accessToken.split(".")[1];
        if (!payload) return false;

        const decodedPayload = JSON.parse(
            atob(payload.replace(/-/g, "+").replace(/_/g, "/"))
        ) as { exp?: number };

        return (
            typeof decodedPayload.exp === "number" &&
            decodedPayload.exp <= Math.floor(Date.now() / 1000) + REFRESH_WINDOW_SECONDS
        );
    } catch {
        return false;
    }
}

async function refreshAccessToken(request: NextRequest): Promise<string[]> {
    if (!GRAPHQL_ENDPOINT) return [];

    try {
        const response = await fetch(GRAPHQL_ENDPOINT, {
            method: "POST",
            headers: {
                "content-type": "application/json",
                cookie: request.headers.get("cookie") ?? "",
            },
            body: JSON.stringify({ query: REFRESH_MUTATION }),
            cache: "no-store",
        });

        const result = (await response.json()) as {
            data?: { adminRefreshToken?: { success?: boolean } };
        };

        if (!response.ok || !result.data?.adminRefreshToken?.success) {
            return [];
        }

        const headers = response.headers as Headers & {
            getSetCookie?: () => string[];
        };

        return headers.getSetCookie?.() ??
            (headers.get("set-cookie") ? [headers.get("set-cookie")!] : []);
    } catch {
        return [];
    }
}

function setRefreshCookies(response: NextResponse, cookies: string[]): NextResponse {
    for (const cookie of cookies) {
        response.headers.append("set-cookie", cookie);
    }

    return response;
}

export default async function proxy(request: NextRequest) {
    const accessToken = request.cookies.get("adminAccessToken")?.value;
    const refreshToken = request.cookies.get("adminRefreshToken")?.value;
    const { pathname } = request.nextUrl;

    const isPublicRoute =
        pathname === "/login" ||
        pathname === "/forgot-password"

    const needsRefresh = !accessToken || isExpiringSoon(accessToken);
    const refreshedCookies = refreshToken && needsRefresh ? await refreshAccessToken(request) : [];
    const hasSession = Boolean(accessToken && !needsRefresh) || refreshedCookies.length > 0;

    if (pathname === "/login") {
        if (hasSession) {
            return setRefreshCookies(
                NextResponse.redirect(new URL("/", request.url)),
                refreshedCookies
            );
        }

        return NextResponse.next();
    }

    if (isPublicRoute) {
        return setRefreshCookies(NextResponse.next(), refreshedCookies);
    }

    if (!hasSession) {
        const loginUrl = new URL("/login", request.url);

        loginUrl.searchParams.set(
            "redirect",
            request.nextUrl.pathname + request.nextUrl.search
        );

        return NextResponse.redirect(loginUrl);
    }

    return setRefreshCookies(NextResponse.next(), refreshedCookies);
}

export const config = {
    matcher: [
        "/((?!api|graphql|_next|images|favicon.ico).*)",
    ],
};

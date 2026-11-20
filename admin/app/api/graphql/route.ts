import { NextRequest, NextResponse } from "next/server";

const GRAPHQL_ENDPOINT = process.env.NEXT_PUBLIC_GRAPHQL_ENDPOINT;

export async function POST(request: NextRequest) {
    if (!GRAPHQL_ENDPOINT) {
        return NextResponse.json(
            {
                errors: [
                    {
                        message: "NEXT_PUBLIC_GRAPHQL_ENDPOINT is not configured.",
                    },
                ],
            },
            { status: 500 }
        );
    }

    try {
        const body = await request.arrayBuffer();

        const headers = new Headers();

        const contentType = request.headers.get("content-type");
        if (contentType) {
            headers.set("content-type", contentType);
        }

        const cookie = request.headers.get("cookie");
        if (cookie) {
            headers.set("cookie", cookie);
        }

        const authorization = request.headers.get("authorization");
        if (authorization) {
            headers.set("authorization", authorization);
        }

        const apolloRequirePreflight = request.headers.get("apollo-require-preflight");

        if (apolloRequirePreflight) {
            headers.set("apollo-require-preflight", apolloRequirePreflight);
        }

        const response = await fetch(GRAPHQL_ENDPOINT, {
            method: "POST",
            headers,
            body,
            cache: "no-store",
        });

        const responseHeaders = new Headers();

        const responseContentType = response.headers.get("content-type");

        if (responseContentType) {
            responseHeaders.set(
                "content-type",
                responseContentType
            );
        }

        const setCookies = response.headers.getSetCookie?.() ?? [];

        for (const cookie of setCookies) {
            responseHeaders.append("set-cookie", cookie);
        }

        return new NextResponse(response.body, {
            status: response.status,
            headers: responseHeaders,
        });
    } catch (error) {
        console.error("GraphQL proxy error:", error);

        return NextResponse.json(
            {
                errors: [
                    {
                        message: "Unable to reach GraphQL API.",
                    },
                ],
            },
            { status: 502 }
        );
    }
}

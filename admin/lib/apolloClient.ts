import { ApolloClient, InMemoryCache, from } from "@apollo/client";
import { CombinedGraphQLErrors } from "@apollo/client/errors";
import { ApolloLink } from "@apollo/client/link";
import { ErrorLink } from "@apollo/client/link/error";
import UploadHttpLink from "apollo-upload-client/UploadHttpLink.mjs";
import { Observable, type Subscription } from "rxjs";

const graphqlEndpoint = process.env.NEXT_PUBLIC_GRAPHQL_ENDPOINT;
const CACHE_KEY = "nwnt-a-apollo-cache";
const MAX_CACHE_SIZE = 5 * 1024 * 1024;

if (!graphqlEndpoint) {
    throw new Error("NEXT_PUBLIC_GRAPHQL_ENDPOINT is not configured.");
}

const uploadLink = new UploadHttpLink({
    uri: typeof window === "undefined" ? graphqlEndpoint : "/api/graphql",
    credentials: "include",
    headers: {
        "apollo-require-preflight": "true",
    },
});

let refreshPromise: Promise<void> | null = null;

function hasUnauthenticatedError(error: unknown): boolean {
    return (
        CombinedGraphQLErrors.is(error) &&
        error.errors.some(
            (graphQLError) => graphQLError.extensions?.code === "UNAUTHENTICATED"
        )
    );
}

async function refreshSession(): Promise<void> {
    if (!refreshPromise) {
        refreshPromise = (async () => {
            const [{ store }, { refreshToken }] = await Promise.all([
                import("@/store/store"),
                import("@/store/authSlice"),
            ]);

            await store.dispatch(refreshToken()).unwrap();
        })().finally(() => {
            refreshPromise = null;
        });
    }

    return refreshPromise;
}

const errorLink = new ErrorLink(({ error, operation, forward }) => {
    const { skipAuthRefresh, hasRetried } = operation.getContext();

    if (skipAuthRefresh || hasRetried || !hasUnauthenticatedError(error)) {
        return;
    }

    return new Observable((observer) => {
        let subscription: Subscription | undefined;
        let cancelled = false;

        void refreshSession()
            .then(() => {
                if (cancelled) return;

                operation.setContext({ hasRetried: true });
                subscription = forward(operation).subscribe(observer);
            })
            .catch(async () => {
                const [{ store }, { logoutUser }] = await Promise.all([
                    import("@/store/store"),
                    import("@/store/authSlice"),
                ]);

                void store.dispatch(logoutUser());

                if (!cancelled) observer.error(error);
            });

        return () => {
            cancelled = true;
            subscription?.unsubscribe();
        };
    });
});

const cache = new InMemoryCache();

function removePersistedCache(): void {
    if (typeof window !== "undefined") {
        localStorage.removeItem(CACHE_KEY);
    }
}

if (typeof window !== "undefined") {
    try {
        const savedCache = localStorage.getItem(CACHE_KEY);

        if (savedCache) {
            cache.restore(JSON.parse(savedCache));
        }
    } catch {
        removePersistedCache();
    }
}

let persistTimer: ReturnType<typeof setTimeout> | undefined;

function persistCache(): void {
    if (typeof window === "undefined") return;

    if (persistTimer) clearTimeout(persistTimer);

    persistTimer = setTimeout(() => {
        try {
            const serializedCache = JSON.stringify(cache.extract());

            if (serializedCache.length <= MAX_CACHE_SIZE) {
                localStorage.setItem(CACHE_KEY, serializedCache);
            } else {
                removePersistedCache();
            }
        } catch {
            removePersistedCache();
        }
    }, 250);
}

const persistenceLink = new ApolloLink((operation, forward) => {
    return new Observable((observer) => {
        const subscription = forward(operation).subscribe({
            next: (result) => {
                observer.next(result);
                if (!operation.getContext().skipCachePersistence) {
                    persistCache();
                }
            },
            error: (error) => observer.error(error),
            complete: () => observer.complete(),
        });

        return () => subscription.unsubscribe();
    });
});

const client = new ApolloClient({
    link: from([errorLink, persistenceLink, uploadLink]),
    cache,
});

if (typeof window !== "undefined") {
    client.onClearStore(async () => {
        if (persistTimer) clearTimeout(persistTimer);
        removePersistedCache();
    });
}

export async function clearApolloCache(): Promise<void> {
    await client.clearStore();
}

export default client;

export default function buildCSP(): string {
    const isDev = process.env.NODE_ENV === "development";

    const directives = {
        "default-src": ["'self'"],

        "script-src": [
            "'self'",
            "'unsafe-inline'",
            ...(isDev ? ["'unsafe-eval'"] : []),
        ],

        "style-src": [
            "'self'",
            "'unsafe-inline'",
        ],

        "img-src": [
            "'self'",
            "data:",
            "blob:",
        ],

        "font-src": [
            "'self'",
            "data:",
        ],

        "connect-src": [
            "'self'",
            ...(isDev ? ["http://127.0.0.1:3002"] : []),
            "ws:",
            "wss:",
        ],

        "worker-src": [
            "'self'",
            "blob:",
        ],

        "frame-src": [
            "'self'",
        ],

        "frame-ancestors": [
            "'self'",
        ],

        "manifest-src": [
            "'self'",
        ],

        "media-src": [
            "'self'",
        ],

        "object-src": [
            "'none'",
        ],

        "base-uri": [
            "'self'",
        ],

        "form-action": [
            "'self'",
        ],

        "upgrade-insecure-requests": [],

    } satisfies Record<string, string[]>;

    return Object.entries(directives)
        .map(([key, value]) =>
            value.length ? `${key} ${value.join(" ")}` : key
        )
        .join("; ");
}
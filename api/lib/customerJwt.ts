import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../utils/env.js";

export interface CustomerSession {
    customerId: number;
    sessionVersion: number;
}

const ACCESS_AUDIENCE = "exomaerc-customer-access";
const REFRESH_AUDIENCE = "exomaerc-customer-refresh";

export function generateCustomerAccessToken(session: CustomerSession) {
    return jwt.sign(session, env.CUSTOMER_ACCESS_TOKEN_SECRET, {
        audience: ACCESS_AUDIENCE,
        expiresIn: (env.CUSTOMER_ACCESS_TOKEN_EXPIRES_IN || "15m") as SignOptions["expiresIn"],
    });
}

export function generateCustomerRefreshToken(session: CustomerSession) {
    return jwt.sign(session, env.CUSTOMER_REFRESH_TOKEN_SECRET, {
        audience: REFRESH_AUDIENCE,
        expiresIn: (env.CUSTOMER_REFRESH_TOKEN_EXPIRES_IN || "7d") as SignOptions["expiresIn"],
    });
}

export function readCustomerSession(token: unknown, kind: "access" | "refresh"): CustomerSession | null {
    if (typeof token !== "string") return null;
    try {
        const secret = kind === "access" ? env.CUSTOMER_ACCESS_TOKEN_SECRET : env.CUSTOMER_REFRESH_TOKEN_SECRET;
        const audience = kind === "access" ? ACCESS_AUDIENCE : REFRESH_AUDIENCE;
        const payload = jwt.verify(token, secret, { audience, algorithms: ["HS256"] });
        if (typeof payload === "string" ||
            !Number.isSafeInteger(payload.customerId) || payload.customerId < 1 ||
            !Number.isSafeInteger(payload.sessionVersion) || payload.sessionVersion < 0) return null;
        return { customerId: payload.customerId, sessionVersion: payload.sessionVersion };
    } catch {
        return null;
    }
}

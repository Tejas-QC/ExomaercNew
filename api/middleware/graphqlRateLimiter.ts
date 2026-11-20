import rateLimit from "express-rate-limit"
import { env } from "../utils/env.js";

export const graphqlRateLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minutes
    max: 1000,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many requests. Please try again later.",
    },
    skip: () => env.NODE_ENV === "development",
});
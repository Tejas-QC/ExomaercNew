import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../utils/env.js";

const ACCESS_SECRET = env.ADMIN_ACCESS_TOKEN_SECRET!;
const REFRESH_SECRET = env.ADMIN_REFRESH_TOKEN_SECRET!;
const ACCESS_EXPIRES_IN = env.ADMIN_ACCESS_TOKEN_EXPIRES_IN || "15m";
const REFRESH_EXPIRES_IN = env.ADMIN_REFRESH_TOKEN_EXPIRES_IN || "7d";

interface PatientPayload {
    id: bigint | number | string;
    phone: string;
    firstName: string;
    lastName: string;
}

/**
 * Generates an access token for authentication.
 *
 * @param {User} user - The user object for whom the access token is being generated.
 * @returns {Promise<string>} - A promise that resolves to the generated access token.
 */
export const generateAccessToken = (payload: any) => {
    return jwt.sign(payload, ACCESS_SECRET, {
        expiresIn: ACCESS_EXPIRES_IN as SignOptions["expiresIn"],
    });
};

/**
 * Generates a refresh token for authentication.
 *
 * @param {User} user - The user object for whom the refresh token is being generated.
 * @returns {Promise<string>} - A promise that resolves to the generated refresh token.
 */
export const generateRefreshToken = (payload: any) => {
    return jwt.sign(payload, REFRESH_SECRET, {
        expiresIn: REFRESH_EXPIRES_IN as SignOptions["expiresIn"],
    });
};

/**
 * Verifies an admin access token.
 *
 * @param {string} token - The access token to verify.
 * @return {Promise<boolean>} A promise that resolves to true if the token is valid, false otherwise.
 */
export const verifyAccessToken = (token: string) => jwt.verify(token, ACCESS_SECRET);

/**
 * Verifies a refresh token.
 *
 * @param {string} token - The refresh token to verify.
 * @return {Promise<boolean>} A promise that resolves to true if the token is valid, false otherwise.
 */
export const verifyRefreshToken = (token: string) => jwt.verify(token, REFRESH_SECRET);
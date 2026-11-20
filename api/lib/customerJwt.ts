import jwt from "jsonwebtoken";
import { env } from "../utils/env.js";

const ACCESS_SECRET = env.CUSTOMER_ACCESS_TOKEN_SECRET!;
const REFRESH_SECRET = env.CUSTOMER_REFRESH_TOKEN_SECRET!;
const ACCESS_EXPIRES_IN = env.CUSTOMER_ACCESS_TOKEN_EXPIRES_IN || "15m";
const REFRESH_EXPIRES_IN = env.CUSTOMER_REFRESH_TOKEN_EXPIRES_IN || "7d";

interface CustomerPayload {
    id: bigint | number | string;
    email: string;
    firstName: string;
    lastName: string;
}

/**
 * Generates a customer access token.
 *
 * @param {Object} options - The options for generating the token.
 * @param {string} options.customerId - The ID of the customer.
 * @param {number} options.expiresIn - The duration in seconds for which the token is valid.
 * @return {Promise<string>} A promise that resolves to the generated token.
 */
export const generateCustomerAccessToken = (payload: CustomerPayload) => {
    return jwt.sign(payload, ACCESS_SECRET, {
        expiresIn: ACCESS_EXPIRES_IN,
    } as jwt.SignOptions);
};

/**
 * Generates a customer refresh token.
 *
 * @return {Promise<string>} A promise that resolves to the generated refresh token.
 */
export const generateCustomerRefreshToken = (payload: CustomerPayload) => {
    return jwt.sign(payload, REFRESH_SECRET, {
        expiresIn: REFRESH_EXPIRES_IN,
    } as jwt.SignOptions);
};

/**
 * Verifies a customer access token.
 *
 * @param {string} token - The access token to verify.
 * @return {Promise<boolean>} A promise that resolves to true if the token is valid, false otherwise.
 */
export const verifyCustomerAccessToken = (token: string) => {
    return jwt.verify(token, ACCESS_SECRET);
};

/**
 * Verifies a customer refresh token.
 *
 * @param {string} token - The refresh token to verify.
 * @return {Promise<boolean>} A promise that resolves to true if the token is valid, false otherwise.
 */
export const verifyCustomerRefreshToken = (token: string) => {
    return jwt.verify(token, REFRESH_SECRET);
};
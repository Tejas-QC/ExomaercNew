import { Response } from "express";

const isProduction = process.env.NODE_ENV === "production";

/**
 * Sets the authentication cookies in the response.
 *
 * @param {Response} res - The response object.
 * @param {string} accessToken - The access token.
 * @param {string} refreshToken - The refresh token.
 * @returns {void}
 */
export const setAuthCookies = (
    res: Response,
    accessToken: string,
    refreshToken: string
) => {
    res.cookie("adminAccessToken", accessToken, {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction
            ? ("strict" as const)
            : ("lax" as const),
        maxAge: 15 * 60 * 1000, // 15 minutes
    });

    res.cookie("adminRefreshToken", refreshToken, {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction
            ? ("strict" as const)
            : ("lax" as const),
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });
};

/**
 * Clears the authentication cookies.
 *
 * @return {void}
 */
export const clearAuthCookies = (res: Response) => {
    res.clearCookie("adminAccessToken", {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction
            ? ("strict" as const)
            : ("lax" as const),
    });

    res.clearCookie("adminRefreshToken", {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction
            ? ("strict" as const)
            : ("lax" as const),
    });
};
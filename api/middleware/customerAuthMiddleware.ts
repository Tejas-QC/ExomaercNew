import { verifyCustomerAccessToken } from "../lib/customerJwt";
import prisma from "../lib/prisma.js";

/**
 * Middleware for customer authentication.
 *
 * @param {Request} req - The request object.
 * @param {Response} res - The response object.
 * @param {NextFunction} next - The next function.
 * @return {Promise<void>} A promise that resolves when the middleware is finished.
 */
export const customerAuthMiddleware = async (req: any) => {

    const token = req.cookies.accessToken;

    if (!token) {
        return null;
    }

    try {
        const customer = verifyCustomerAccessToken(token) as any;

        const customerExists = await prisma.customer.findFirst({
            where: {
                id: customer.id,
                deletedAt: null,
                verified: true,
            },
        });

        if (!customerExists) {
            return null;
        }

        return customer;

    } catch {
        return null;
    }
};
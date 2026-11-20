import type { Request, Response } from "express";
import { GraphQLError } from "graphql";
import type { CustomerSession } from "../../lib/customerJwt.js";
import { customerAuthService } from "../../services/customerAuthService.js";
import { customerService, type AddressInput, type CustomerInput } from "../../services/customerService.js";

type Context = { req: Request; res: Response; customer: { id: number; sessionVersion: number } | null };

function session(context: Context): CustomerSession {
    if (!context.customer) {
        throw new GraphQLError("Sign in to continue.", { extensions: { code: "UNAUTHENTICATED" } });
    }
    return { customerId: context.customer.id, sessionVersion: context.customer.sessionVersion };
}

export const customerAccountResolver = {
    Query: {
        customerMe: (_: unknown, __: unknown, context: Context) =>
            context.customer ? customerService.getOwn(session(context)) : null,
    },
    Mutation: {
        customerRegister: (_: unknown, { input }: { input: CustomerInput & { password: string } }) =>
            customerAuthService.register(input),
        customerRequestVerification: (_: unknown, { email }: { email: string }) =>
            customerAuthService.requestVerification(email),
        customerVerifyEmail: (_: unknown, { token, password }: { token: string; password: string }) =>
            customerAuthService.verify(token, password),
        customerRequestPasswordReset: (_: unknown, { email }: { email: string }) =>
            customerAuthService.requestReset(email),
        customerResetPassword: (_: unknown, { token, password }: { token: string; password: string }, { res }: Context) =>
            customerAuthService.reset(token, password, res),
        customerLogin: (_: unknown, { email, password }: { email: string; password: string }, { res }: Context) =>
            customerAuthService.login(email, password, res),
        customerRefresh: (_: unknown, __: unknown, { req, res }: Context) => customerAuthService.refresh(req, res),
        customerLogout: (_: unknown, __: unknown, { res }: Context) => customerAuthService.logout(res),
        updateMyCustomerProfile: (_: unknown, { input }: { input: Omit<CustomerInput, "email" | "profileImage"> }, context: Context) =>
            customerService.updateOwn(session(context), input),
        addMyCustomerAddress: (_: unknown, { input }: { input: AddressInput }, context: Context) => {
            const current = session(context);
            return customerService.addAddress(current.customerId, input, current);
        },
        updateMyCustomerAddress: (_: unknown, { id, input }: { id: number; input: AddressInput }, context: Context) => {
            const current = session(context);
            return customerService.updateAddress(current.customerId, id, input, current);
        },
        makeDefaultMyCustomerAddress: (_: unknown, { id }: { id: number }, context: Context) => {
            const current = session(context);
            return customerService.makeDefault(current.customerId, id, current);
        },
        deleteMyCustomerAddress: (_: unknown, { id }: { id: number }, context: Context) => {
            const current = session(context);
            return customerService.removeAddress(current.customerId, id, current);
        },
    },
};

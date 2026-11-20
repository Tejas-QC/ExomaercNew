import { GraphQLError } from "graphql";
import adminAuthService from "../../services/adminAuthService.js";

const adminAuthResolver = {
    Mutation: {

        /**
         * Resolves the admin login mutation.
         *
         * @param {_: unknown} _ - Unused parameter.
         * @param {Object} args - The arguments for the admin login mutation.
         * @param {string} args.email - The email of the admin.
         * @param {string} args.password - The password of the admin.
         * @param {any} context - The GraphQL execution context.
         * @returns {Promise<any>} - A promise that resolves to the result of the admin login.
         */
        adminLogin: (
            _: unknown,
            args: { email: string; password: string },
            context: any
        ) => {
            return adminAuthService.login(args, context.res);
        },

        /**
         * Resolves the admin refresh token mutation.
         *
         * @param {_: unknown} _ - Unused parameter.
         * @param {_: unknown} __ - Unused parameter.
         * @param {any} context - The GraphQL execution context.
         * @returns {Promise<any>} - A promise that resolves to the result of the admin refresh token.
         */
        adminRefreshToken: (
            _: unknown,
            __: unknown,
            context: any
        ) => {
            return adminAuthService.refreshToken(
                context.req,
                context.res
            );
        },

        /**
         * Update the profile of an admin user.
         *
         * @async
         * @param {Object} args - The arguments for updating the profile.
         * @param {number} args.adminId - The ID of the admin user.
         * @param {Object} args.options - The options for updating the profile.
         * @param {string} [args.options.firstName] - The new first name for the admin user.
         * @param {string} [args.options.lastName] - The new last name for the admin user.
         * @param {string} [args.options.email] - The new email for the admin user.
         * @returns {Promise<Object>} - A promise that resolves to an object with the updated profile.
         * @throws {Error} - If an error occurs while updating the profile.
         */
        adminUpdateProfile: (
            _: unknown,
            args: {
                firstName: string;
                lastName: string;
                email: string;
                profileImage?: any;
            },
            context: any
        ) => {
            if (!context.admin) {
                throw new GraphQLError("Unauthorized", { extensions: { code: "UNAUTHENTICATED" } });
            }
            return adminAuthService.updateProfile(context.admin.id, args);
        },

        /**
         * Change the password for an admin user.
         *
         * @async
         * @param {Object} args - The arguments for changing the password.
         * @param {number} args.adminId - The ID of the admin user.
         * @param {string} args.currentPassword - The current password.
         * @param {string} args.newPassword - The new password.
         * @param {string} args.confirmPassword - The confirmation of the new password.
         * @returns {Promise<Object>} - A promise that resolves to an object with a message indicating the success of the password change.
         * @throws {Error} - If an error occurs while changing the password.
         */
        adminChangePassword: (
            _: unknown,
            args: {
                currentPassword: string;
                newPassword: string;
                confirmPassword: string;
            },
            context: any
        ) => {
            if (!context.admin) {
                throw new GraphQLError("Unauthorized", { extensions: { code: "UNAUTHENTICATED" } });
            }
            return adminAuthService.changePassword(context.admin.id, args);
        },

        /**
         * Resolves the admin logout mutation.
         *
         * @param {_: unknown} _ - Unused parameter.
         * @param {_: unknown} __ - Unused parameter.
         * @param {any} context - The GraphQL execution context.
         * @returns {Promise<any>} - A promise that resolves to the result of the admin logout.
         */
        adminLogout: (
            _: unknown,
            __: unknown,
            context: any
        ) => {
            return adminAuthService.logout(context.res);
        },

        // /**
        //  * Generates and stores a time-limited OTP for a password reset request.
        //  *
        //  * @param {unknown} _ - Unused parameter.
        //  * @param {Object} args - The arguments for the password reset request.
        //  * @param {string} args.email - The email address associated with the admin account.
        //  * @returns {Promise<string>} A promise that resolves to a generic confirmation message to avoid account enumeration.
        //  */
        // adminForgotPassword: (
        //     _: unknown,
        //     args: {
        //         email: string;
        //     }
        // ) => {
        //     return adminAuthService.forgotPassword(args);
        // },

        // /**
        //  * Verifies the OTP for a password reset request.
        //  *
        //  * @param {unknown} _ - Unused parameter.
        //  * @param {Object} args - The arguments for the password reset request.
        //  * @param {string} args.email - The email address associated with the admin account.
        //  * @param {string} args.otp - The OTP provided by the admin for password reset.
        //  * @returns {Promise<string>} A promise that resolves to a success message if the OTP is valid, or an error message if it is not.
        //  */
        // adminVerifyForgotPasswordOtp: (
        //     _: unknown,
        //     args: {
        //         email: string;
        //         otp: string;
        //         newPassword: string;
        //         confirmPassword: string;
        //     }
        // ) => {
        //     return adminAuthService.verifyForgotPasswordOtp(args);
        // },
    },
};

export default adminAuthResolver;
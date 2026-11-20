import bcrypt from "bcrypt";
import prisma from "../lib/prisma.js";
import { generateAccessToken, generateRefreshToken, verifyRefreshToken, } from "../lib/adminJwt.js";
import { setAuthCookies, clearAuthCookies } from "../utils/adminCookies.js";
import permissionService from "./permissionService.js";
import storageService from "./storageService.js";

class AdminAuthService {
  /**
   * Logs in a user with the provided email and password.
   *
   * @param {Object} options - The login options.
   * @param {string} options.email - The user's email.
   * @param {string} options.password - The user's password.
   * @param {Response} res - The response object.
   * @returns {Promise<void>} - A promise that resolves when the login is successful.
   */
  async login({ email, password }: any, res: any) {
    const admin = await prisma.admin.findFirst({
      where: {
        email: email,
        deletedAt: null,
      },
    });

    if (!admin) {
      throw new Error("Invalid credentials");
    }

    if (!admin.isActive) {
      throw new Error(
        "Your account has been deactivated. Please contact the administrator.",
      );
    }

    const match = await bcrypt.compare(password, admin.password);

    if (!match) {
      throw new Error("Invalid credentials");
    }

    const payload = {
      id: admin.id,
      firstName: admin.firstName,
      lastName: admin.lastName,
      email: admin.email,
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    setAuthCookies(res, accessToken, refreshToken);

    const { permissions, isSuperAdmin } =
      await permissionService.getAdminPermissions(admin.id);

    return {
      success: true,
      message: "Login successful",
      admin: {
        id: admin.id,
        firstName: admin.firstName,
        lastName: admin.lastName,
        email: admin.email,
        profileImage: storageService.getFileUrl(admin.profileImage),
        isActive: admin.isActive,
        isSuperAdmin,
        permissions,
      },
    };
  }

  /**
     * Refresh the access token for a user.
     *
     * @async
     * @param {Object} req - The request object.
     * @param {Object} res - The response object.
     * @returns {Promise<Object>} - A promise that resolves to an object with the refreshed access token.
     * @throws {Error} - If an error occurs while refreshing the access token.
     */
  async refreshToken(req: any, res: any) {

    const token = req.cookies.adminRefreshToken;

    if (!token) {
      throw new Error("Unauthorized");
    }

    const payload = verifyRefreshToken(token) as any;

    const admin = await prisma.admin.findFirst({
      where: {
        id: payload.id,
        deletedAt: null,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        profileImage: true,
        isActive: true,
      },
    });

    if (!admin) {
      throw new Error("Admin not found");
    }

    if (!admin.isActive) {
      clearAuthCookies(res);
      throw new Error("Your account has been deactivated.");
    }

    const refreshPayload: any = {
      id: admin.id,
      firstName: admin.firstName,
      lastName: admin.lastName,
      email: admin.email,
    };

    const accessToken = generateAccessToken(
      refreshPayload
    );

    const refreshToken = generateRefreshToken(
      refreshPayload
    );

    setAuthCookies(
      res,
      accessToken,
      refreshToken
    );

    const { permissions, isSuperAdmin } =
      await permissionService.getAdminPermissions(admin.id);

    return {
      success: true,
      message: "Token refreshed",
      admin: {
        id: admin.id,
        firstName: admin.firstName,
        lastName: admin.lastName,
        email: admin.email,
        profileImage: storageService.getFileUrl(admin.profileImage),
        isActive: admin.isActive,
        isSuperAdmin,
        permissions,
      },
    };
  };

  /**
     * Update the profile of an admin user.
     *
     * @async
     * @param {number} adminId - The ID of the admin user.
     * @param {Object} options - The options for updating the profile.
     * @param {string} [options.firstName] - The new first name for the admin user.
     * @param {string} [options.lastName] - The new last name for the admin user.
     * @param {string} [options.email] - The new email for the admin user.
     * @returns {Promise<Object>} - A promise that resolves to an object with the updated profile.
     * @throws {Error} - If an error occurs while updating the profile.
     */
  async updateProfile(
    adminId: number,
    {
      firstName,
      lastName,
      email,
      profileImage,
    }: any
  ) {

    const admin = await prisma.admin.findFirst({
      where: {
        id: adminId,
        deletedAt: null,
      },
    });

    if (!admin) {
      throw new Error("Admin not found");
    }

    const emailExists = await prisma.admin.findFirst({
      where: {
        email: email,
        deletedAt: null,
        NOT: {
          id: adminId,
        },
      },
    });

    if (emailExists) {
      throw new Error("Email already exists");
    }

    let imageKey = admin.profileImage;

    if (profileImage) {

      if (admin.profileImage) {
        await storageService.deleteFile(
          admin.profileImage
        );
      }

      imageKey = await storageService.uploadFile(profileImage, "profile-images");
    }

    const updatedAdmin = await prisma.admin.update({
      where: {
        id: adminId,
      },
      data: {
        firstName: firstName,
        lastName: lastName,
        email: email,
        profileImage: imageKey,
      },
    });

    const { permissions, isSuperAdmin } =
      await permissionService.getAdminPermissions(adminId);

    return {
      success: true,
      message: "Profile updated successfully",
      admin: {
        id: updatedAdmin.id,
        firstName: updatedAdmin.firstName,
        lastName: updatedAdmin.lastName,
        email: updatedAdmin.email,
        profileImage: storageService.getFileUrl(updatedAdmin.profileImage),
        isActive: updatedAdmin.isActive,
        isSuperAdmin,
        permissions,
      },
    };
  };

  /**
    * Change the password for an admin user.
    *
    * @async
    * @param {number} adminId - The ID of the admin user.
    * @param {Object} options - The options for changing the password.
    * @param {string} options.currentPassword - The current password.
    * @param {string} options.newPassword - The new password.
    * @param {string} options.confirmPassword - The confirmation of the new password.
    * @returns {Promise<Object>} - A promise that resolves to an object with a message indicating the success of the password change.
    * @throws {Error} - If an error occurs while changing the password.
    */
  async changePassword(
    adminId: number,
    {
      currentPassword,
      newPassword,
      confirmPassword,
    }: any
  ) {

    const admin = await prisma.admin.findFirst({
      where: {
        id: adminId,
        deletedAt: null,
      },
    });

    if (!admin) {
      throw new Error("Admin not found");
    }

    const match = await bcrypt.compare(
      currentPassword,
      admin.password
    );

    if (!match) {
      throw new Error("Current password is incorrect.");
    }

    if (newPassword !== confirmPassword) {
      throw new Error("Passwords do not match.");
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.admin.update({
      where: {
        id: adminId,
      },
      data: {
        password: hashedPassword,
      },
    });

    return "Password changed successfully";
  };

  /**
   * Logs out the user and invalidates the session.
   *
   * @param {Response} res - The response object.
   * @returns {Promise<void>} - A promise that resolves when the logout is successful.
   */
  logout(res: any) {
    clearAuthCookies(res);
    return "Logout successful";
  }
}

export default new AdminAuthService();
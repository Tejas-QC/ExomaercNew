import { GraphQLError } from "graphql";
import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { Readable } from "stream";
import { env } from "../utils/env.js";

export type ImageUpload = Promise<{
    mimetype: string;
    createReadStream: () => Readable;
}>;

const PROFILE_IMAGE_LIMIT = 2 * 1024 * 1024;

class StorageService {
    private uploadDir = path.resolve("uploads");

    /**
     * Convert upload stream to Buffer.
     */
    private async streamToBuffer(
        stream: Readable,
        maxBytes = Infinity,
    ): Promise<Buffer> {
        const chunks: Buffer[] = [];

        let size = 0;
        for await (const chunk of stream) {
            const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
            size += buffer.length;
            if (size > maxBytes) {
                throw new GraphQLError("Profile images must be 2 MB or smaller.", {
                    extensions: { code: "BAD_USER_INPUT" },
                });
            }
            chunks.push(buffer);
        }

        return Buffer.concat(chunks);
    }

    /**
     * Upload a file to local storage.
     */
    async uploadFile(
        file: any,
        folder = "files"
    ): Promise<string> {
        const upload = await file;

        const {
            filename,
            createReadStream,
        } = upload;

        const buffer = await this.streamToBuffer(createReadStream());
        return this.writeBuffer(buffer, folder, path.extname(filename));
    }

    /** Saves a validated customer profile image using a server-chosen extension. */
    async uploadCustomerProfileImage(file: ImageUpload): Promise<string> {
        const { mimetype, createReadStream } = await file;
        const buffer = await this.streamToBuffer(createReadStream(), PROFILE_IMAGE_LIMIT);
        const jpeg = buffer.length >= 4 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
        const png = buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
        const webp = buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" &&
            buffer.toString("ascii", 8, 12) === "WEBP";
        let extension: string;
        if (mimetype === "image/jpeg" && jpeg) extension = ".jpg";
        else if (mimetype === "image/png" && png) extension = ".png";
        else if (mimetype === "image/webp" && webp) extension = ".webp";
        else {
            throw new GraphQLError("Choose a valid JPEG, PNG, or WebP image.", {
                extensions: { code: "BAD_USER_INPUT" },
            });
        }
        return this.writeBuffer(buffer, "customer-profile-images", extension);
    }

    private async writeBuffer(buffer: Buffer, folder: string, extension: string): Promise<string> {
        const key = `${folder}/${randomUUID()}${extension}`;
        const filePath = path.join(this.uploadDir, key);
        await fs.mkdir(path.dirname(filePath), { recursive: true });
        await fs.writeFile(filePath, buffer);
        return key;
    }

    /**
     * Delete a file from local storage.
     */
    async deleteFile(
        key: string
    ): Promise<void> {
        if (!key) {
            return;
        }

        const filePath = path.join(
            this.uploadDir,
            key
        );

        try {
            await fs.unlink(filePath);
        } catch (error: any) {
            // Ignore if file doesn't exist
            if (error.code !== "ENOENT") {
                throw error;
            }
        }
    }

    /**
     * Get public URL for uploaded file.
     */
    getFileUrl(
        key?: string | null
    ): string | null {
        if (!key) {
            return null;
        }

        const encodedKey = key
            .split("/")
            .map(encodeURIComponent)
            .join("/");

        return `${env.BACKEND_URL}/uploads/${encodedKey}`;
    }
}

export default new StorageService();
import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { Readable } from "stream";
import { env } from "../utils/env.js";

class StorageService {
    private uploadDir = path.resolve("uploads");

    /**
     * Convert upload stream to Buffer.
     */
    private async streamToBuffer(
        stream: Readable
    ): Promise<Buffer> {
        const chunks: Buffer[] = [];

        for await (const chunk of stream) {
            chunks.push(
                Buffer.isBuffer(chunk)
                    ? chunk
                    : Buffer.from(chunk)
            );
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

        // Get extension
        const extension = path.extname(filename);

        // Generate unique filename
        const fileName = `${randomUUID()}${extension}`;

        // Example:
        // files/550e8400-e29b-41d4-a716-446655440000.jpg
        const key = `${folder}/${fileName}`;

        // Full local path
        const filePath = path.join(
            this.uploadDir,
            key
        );

        // Create directory if it doesn't exist
        await fs.mkdir(
            path.dirname(filePath),
            {
                recursive: true,
            }
        );

        // Read upload stream
        const stream = createReadStream();

        // Convert stream to buffer
        const buffer =
            await this.streamToBuffer(stream);

        // Save file
        await fs.writeFile(
            filePath,
            buffer
        );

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
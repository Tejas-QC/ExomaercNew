import { GraphQLError } from "graphql";
import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { Readable } from "stream";
import sharp from "sharp";
import { env } from "../utils/env.js";

export type ImageUpload = Promise<{
    mimetype: string;
    createReadStream: () => Readable;
}>;
export type MediaImageUpload = Promise<Awaited<ImageUpload> & { filename: string }>;

const PROFILE_IMAGE_LIMIT = 2 * 1024 * 1024;
const MEDIA_IMAGE_LIMIT = 10 * 1024 * 1024;
const MEDIA_PIXEL_LIMIT = 24_000_000;
const mediaFormats = {
    "image/jpeg": "jpeg",
    "image/png": "png",
    "image/webp": "webp",
} as const;

class StorageService {
    private uploadDir = path.resolve("uploads");

    /**
     * Convert upload stream to Buffer.
     */
    private async streamToBuffer(
        stream: Readable,
        maxBytes = Infinity,
        limitMessage = "Profile images must be 2 MB or smaller.",
    ): Promise<Buffer> {
        const chunks: Buffer[] = [];

        let size = 0;
        for await (const chunk of stream) {
            const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
            size += buffer.length;
            if (size > maxBytes) {
                throw new GraphQLError(limitMessage, {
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

    async uploadMediaImage(file: MediaImageUpload) {
        const { filename, mimetype, createReadStream } = await file;
        const buffer = await this.streamToBuffer(createReadStream(), MEDIA_IMAGE_LIMIT, "Images must be 10 MB or smaller.");
        const badImage = () => new GraphQLError("Choose a static JPEG, PNG, or WebP image with up to 24 megapixels.", {
            extensions: { code: "BAD_USER_INPUT" },
        });
        const format = mediaFormats[mimetype as keyof typeof mediaFormats];
        if (!format) throw badImage();

        let output;
        try {
            const image = sharp(buffer, { limitInputPixels: MEDIA_PIXEL_LIMIT, failOn: "warning" });
            const metadata = await image.metadata();
            if (metadata.format !== format || (metadata.pages ?? 1) !== 1) throw badImage();
            output = await image.rotate().toFormat(format).toBuffer({ resolveWithObject: true });
        } catch {
            throw badImage();
        }
        if (output.data.length > MEDIA_IMAGE_LIMIT) {
            throw new GraphQLError("The processed image exceeds 10 MB.", { extensions: { code: "BAD_USER_INPUT" } });
        }
        const safeName = filename.replace(/\\/g, "/").split("/").pop()?.replace(/[\u0000-\u001f\u007f]/g, "").trim();
        return {
            storageKey: await this.writeBuffer(output.data, "catalog-media", format === "jpeg" ? ".jpg" : `.${format}`),
            originalFilename: safeName?.slice(0, 255) || `image.${format}`,
            mimeType: mimetype,
            sizeBytes: output.data.length,
            width: output.info.width,
            height: output.info.height,
        };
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

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import nodemailer from "nodemailer";
import { env } from "../utils/env.js";

type Purpose = "verify" | "reset";

export async function sendCustomerLink(email: string, purpose: Purpose, token: string) {
    const route = purpose === "verify" ? "/verify-email" : "/reset-password";
    const url = new URL(route, env.FRONTEND_URL || "http://127.0.0.1:3000");
    url.searchParams.set("token", token);
    const subject = purpose === "verify" ? "Verify your Exomaerc email" : "Reset your Exomaerc password";
    const text = `${subject}\n\n${url.href}\n\nThis link can only be used once. If you didn’t request it, you can ignore this email.`;

    const outbox = process.env.CUSTOMER_MAIL_OUTBOX;
    if (env.NODE_ENV === "development" && outbox) {
        const directory = path.resolve(outbox);
        const uploads = path.resolve("uploads");
        if (directory === uploads || directory.startsWith(uploads + path.sep)) {
            throw new Error("The customer mail outbox must be outside uploads.");
        }
        await mkdir(directory, { recursive: true, mode: 0o700 });
        await writeFile(path.join(directory, `${Date.now()}-${randomUUID()}.txt`),
            `To: ${email}\nSubject: ${subject}\n\n${text}\n`, { mode: 0o600, flag: "wx" });
        return;
    }

    const host = process.env.CUSTOMER_SMTP_HOST;
    const from = process.env.CUSTOMER_SMTP_FROM;
    if (!host || !from) throw new Error("Configure customer SMTP or the development mail outbox.");
    const port = Number(process.env.CUSTOMER_SMTP_PORT || 587);
    const secure = process.env.CUSTOMER_SMTP_SECURE === "true";
    const user = process.env.CUSTOMER_SMTP_USER;
    const pass = process.env.CUSTOMER_SMTP_PASSWORD;
    const transport = nodemailer.createTransport({
        host, port, secure,
        requireTLS: !secure && env.NODE_ENV === "production",
        auth: user ? { user, pass } : undefined,
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
    });
    await transport.sendMail({ from, to: email, subject, text });
}

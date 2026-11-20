import dotenv from "dotenv";

dotenv.config();

export const env = {
  NODE_ENV: process.env.NODE_ENV || "development",

  APP_HOST: process.env.APP_HOST || "localhost",
  APP_PORT: Number(process.env.APP_PORT) || 8000,

  DB_HOST: process.env.DB_HOST || "127.0.0.1",
  DB_PORT: Number(process.env.DB_PORT) || 3306,
  DB_USER: process.env.DB_USER || "root",
  DB_PASSWORD: process.env.DB_PASSWORD || "",
  DB_NAME: process.env.DB_NAME || "",

  ADMIN_ACCESS_TOKEN_SECRET: process.env.ADMIN_ACCESS_TOKEN_SECRET!,
  ADMIN_REFRESH_TOKEN_SECRET: process.env.ADMIN_REFRESH_TOKEN_SECRET!,
  ADMIN_ACCESS_TOKEN_EXPIRES_IN: process.env.ADMIN_ACCESS_TOKEN_EXPIRES_IN!,
  ADMIN_REFRESH_TOKEN_EXPIRES_IN: process.env.ADMIN_REFRESH_TOKEN_EXPIRES_IN!,

  CUSTOMER_ACCESS_TOKEN_SECRET: process.env.CUSTOMER_ACCESS_TOKEN_SECRET!,
  CUSTOMER_REFRESH_TOKEN_SECRET: process.env.CUSTOMER_REFRESH_TOKEN_SECRET!,
  CUSTOMER_ACCESS_TOKEN_EXPIRES_IN: process.env.CUSTOMER_ACCESS_TOKEN_EXPIRES_IN!,
  CUSTOMER_REFRESH_TOKEN_EXPIRES_IN: process.env.CUSTOMER_REFRESH_TOKEN_EXPIRES_IN!,

  CORS_URL: process.env.CORS_URL!,
  FRONTEND_URL: process.env.FRONTEND_URL!,
  BACKEND_URL: process.env.BACKEND_URL!,
};

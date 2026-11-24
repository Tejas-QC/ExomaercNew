import { startStockReservationExpiry } from "./services/stockReservationService.js";
import express, { Express } from "express";
import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@as-integrations/express5";
import typeDefs from "./graphql/schema/index.js";
import resolvers from "./graphql/resolvers/index.js";
import cors from "cors";
import bodyParser from "body-parser";
import { graphqlRateLimiter } from "./middleware/graphqlRateLimiter.js";
import graphqlUploadExpress from "graphql-upload/graphqlUploadExpress.mjs";
import { env } from "./utils/env.js";
import path from "path";
import cookieParser from "cookie-parser";
import { authMiddleware } from "./middleware/authMiddleware.js";
import { customerAuthMiddleware } from "./middleware/customerAuthMiddleware.js";

const host: string = env.APP_HOST;
const port: number = env.APP_PORT;
const corsUrls = (env.CORS_URL || "").split(",").map((url) => url.trim()).filter(Boolean);

async function startServer(): Promise<void> {
  const app: Express = express();

  app.use(
    "/uploads",
    express.static(path.resolve("uploads"))
  );

  const server = new ApolloServer({
    typeDefs,
    resolvers,
  });

  await server.start();

  app.use(cookieParser());

  app.use(
    "/graphql",
    cors({
      origin: corsUrls,
      credentials: true,
    }),
    graphqlRateLimiter,
    graphqlUploadExpress({
      maxFileSize: 10 * 1024 * 1024,
      maxFiles: 5,
    }),
    bodyParser.json(),
    expressMiddleware(server, {
      context: async ({ req, res }) => {
        const admin = await authMiddleware(req);
        const customer = await customerAuthMiddleware(req);

        return {
          req,
          res,
          admin,
          customer,
        };
      },
    })
  );

  app.listen(port, host, () => {
    startStockReservationExpiry();
    console.log(`Server running at http://${host}:${port}/graphql`);
  });
}

startServer().catch(
  (error: Error) => {
    console.error(
      "Failed to start server:",
      error
    );

    process.exit(1);
  }
);

import "tsconfig-paths/register";

import { Logger } from "@nestjs/common";
import { INestApplication } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

import { AppModule } from "./app.module";
import { ApplicationBootstrap } from "./bootstrap/application.bootstrap";

let cachedApp: Promise<INestApplication> | undefined;

async function createApplication(): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule, {
    logger:
      process.env.NODE_ENV === "production"
        ? ["log", "error", "warn"]
        : ["log", "error", "warn", "debug", "verbose"],
  });

  const applicationBootstrap = app.get(ApplicationBootstrap);
  await applicationBootstrap.initialize(app);

  return app;
}

function getApplication(): Promise<INestApplication> {
  if (!cachedApp) {
    cachedApp = createApplication().catch(error => {
      cachedApp = undefined;
      throw error;
    });
  }
  return cachedApp;
}

type VercelRequest = { method?: string; url?: string; body?: unknown };
type VercelResponse = {
  statusCode?: number;
  setHeader?: (name: string, value: string) => unknown;
  end?: (body?: unknown) => unknown;
};

/**
 * Serverless entrypoint for Vercel.
 * Vercel invokes this per request with the matching route dumped straight
 * into the Nest/Express router — no port listening, no long-lived server.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const app = await getApplication();
    const expressApp = app.getHttpAdapter().getInstance();

    expressApp(req, res);
  } catch (error) {
    Logger.error("Request handler failed:", error);
    if (typeof res.setHeader === "function") {
      res.setHeader("Content-Type", "application/json");
    }
    if (typeof res.statusCode === "number") {
      res.statusCode = 500;
    }
    if (typeof res.end === "function") {
      res.end(
        JSON.stringify({ statusCode: 500, message: "Internal server error" }),
      );
    }
  }
}

if (require.main === module) {
  // Standard long-running server mode (Docker / node dist/main)
  createApplication()
    .then(app => {
      const applicationBootstrap = app.get(ApplicationBootstrap);
      return applicationBootstrap.start(app);
    })
    .catch(error => {
      Logger.error("Bootstrap failed:", error);
      process.exit(1);
    });
}

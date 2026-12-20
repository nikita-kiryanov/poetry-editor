import path from "node:path";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { authRouter, requireAuth } from "./auth.js";
import { config } from "./config.js";
import { pool } from "./db.js";
import { poemsRouter } from "./poetry/poems.js";
import { versionsRouter } from "./poetry/versions.js";
import { nodesRouter } from "./prose/nodes.js";
import { projectsRouter } from "./prose/projects.js";
import { threadsRouter } from "./prose/threads.js";

const clientDir = path.resolve(import.meta.dirname, "../../dist/client");

// Built separately from listen() so Electron's main process can host the same app later.
export function createApp() {
    const app = express();
    app.use(express.json());
    app.use(cookieParser(config.sessionSecret));
    if (config.corsOrigin)
        app.use(cors({ origin: config.corsOrigin, credentials: true }));

    app.get("/health", async (_req, res) => {
        await pool.query("SELECT 1");
        res.json({ ok: true });
    });

    app.use(authRouter);

    // In production the built client is served from here too, so page and API share an origin.
    // It is public because it includes the login page.
    if (config.isProduction)
        app.use(express.static(clientDir));

    // Everything registered below needs a login.
    app.use(requireAuth);

    app.use("/poems/:poemId/versions", versionsRouter);
    app.use("/poems", poemsRouter);
    app.use("/projects", projectsRouter);
    app.use("/threads", threadsRouter);
    app.use("/nodes", nodesRouter);

    return app;
}

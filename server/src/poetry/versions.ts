import { Router } from "express";
import type { PoemVersion, PoemVersionDetail } from "../../../shared/types.js";
import { pool } from "../db.js";

// Mounted under /poems/:poemId/versions.
export const versionsRouter = Router({ mergeParams: true });

interface PoemParams {
    poemId: string;
}

interface VersionParams extends PoemParams {
    versionId: string;
}

versionsRouter.get<"/", PoemParams>("/", async (req, res) => {
    const { rows } = await pool.query<PoemVersion>(
        `SELECT version_id, poem_id, message, created_at
         FROM poetry.poem_versions
         WHERE poem_id = $1
         ORDER BY version_id`,
        [req.params.poemId],
    );
    res.json(rows);
});

versionsRouter.get<"/:versionId", VersionParams>("/:versionId", async (req, res) => {
    const { rows } = await pool.query<PoemVersionDetail>(
        `SELECT version_id, poem_id, body, message, created_at
         FROM poetry.poem_versions
         WHERE poem_id = $1 AND version_id = $2`,
        [req.params.poemId, req.params.versionId],
    );
    if (rows.length === 0) {
        res.sendStatus(404);
        return;
    }

    res.json(rows[0]);
});

// Records the body as a new version and clears the poem's draft, atomically.
versionsRouter.post<"/", PoemParams>("/", async (req, res) => {
    if (typeof req.body?.body !== "string") {
        res.status(400).json({ error: "Body must be a string." });
        return;
    }

    const message = typeof req.body.message === "string" ? req.body.message.trim() : "";
    const { rows } = await pool.query<PoemVersion>(
        `WITH cleared AS (
             UPDATE poetry.poems SET draft_body = NULL WHERE poem_id = $1 RETURNING poem_id
         )
         INSERT INTO poetry.poem_versions (poem_id, body, message)
         SELECT poem_id, $2, $3 FROM cleared
         RETURNING version_id, poem_id, message, created_at`,
        [req.params.poemId, req.body.body, message || null],
    );
    if (rows.length === 0) {
        res.sendStatus(404);
        return;
    }

    res.status(201).json(rows[0]);
});

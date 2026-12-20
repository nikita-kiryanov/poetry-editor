import { Router } from "express";
import type { Poem, PoemChanges, PoemDetail } from "../../../shared/types.js";
import { pool } from "../db.js";

export const poemsRouter = Router();

poemsRouter.get("/", async (_req, res) => {
    const { rows } = await pool.query<Poem>(
        "SELECT poem_id, title FROM poetry.poems ORDER BY title",
    );
    res.json(rows);
});

poemsRouter.post("/", async (_req, res) => {
    const { rows } = await pool.query<Poem>(
        "INSERT INTO poetry.poems DEFAULT VALUES RETURNING poem_id, title",
    );
    res.status(201).json(rows[0]);
});

poemsRouter.get("/:poemId", async (req, res) => {
    const { rows } = await pool.query<PoemDetail>(
        `SELECT poem_id, title, draft_body, latest.body AS latest_version_body
         FROM poetry.poems
         LEFT JOIN LATERAL (
             SELECT body FROM poetry.poem_versions
             WHERE poem_versions.poem_id = poems.poem_id
             ORDER BY version_id DESC
             LIMIT 1
         ) AS latest ON true
         WHERE poem_id = $1`,
        [req.params.poemId],
    );
    if (rows.length === 0) {
        res.sendStatus(404);
        return;
    }

    res.json(rows[0]);
});

// The poem's versions go with it (ON DELETE CASCADE).
poemsRouter.delete("/:poemId", async (req, res) => {
    const { rowCount } = await pool.query(
        "DELETE FROM poetry.poems WHERE poem_id = $1", [req.params.poemId]
    );
    res.sendStatus(rowCount ? 204 : 404);
});

poemsRouter.delete("/:poemId/draft", async (req, res) => {
    const { rowCount } = await pool.query(
        "UPDATE poetry.poems SET draft_body = NULL WHERE poem_id = $1", [req.params.poemId]
    );
    res.sendStatus(rowCount ? 204 : 404);
});

poemsRouter.patch("/:poemId", async (req, res) => {
    const { title, draft_body }: PoemChanges = req.body ?? {};
    if ((title !== undefined && typeof title !== "string")
        || (draft_body !== undefined && typeof draft_body !== "string")) {
        res.status(400).json({ error: "Title and draft_body must be strings." });
        return;
    }

    const { rowCount } = await pool.query(
        `UPDATE poetry.poems
         SET title = COALESCE($1, title), draft_body = COALESCE($2, draft_body)
         WHERE poem_id = $3`,
        [title?.trim() ?? null, draft_body ?? null, req.params.poemId],
    );
    res.sendStatus(rowCount ? 204 : 404);
});

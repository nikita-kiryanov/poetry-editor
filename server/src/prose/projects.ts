import { Router } from "express";
import type { Project, ProjectChanges, Thread } from "../../../shared/types.js";
import { pool } from "../db.js";

export const projectsRouter = Router();

projectsRouter.get("/", async (_req, res) => {
    const { rows } = await pool.query<Project>(
        "SELECT project_id, title FROM prose.projects ORDER BY title, project_id",
    );
    res.json(rows);
});

projectsRouter.post("/", async (_req, res) => {
    const { rows } = await pool.query<Project>(
        "INSERT INTO prose.projects DEFAULT VALUES RETURNING project_id, title",
    );
    res.status(201).json(rows[0]);
});

projectsRouter.patch("/:projectId", async (req, res) => {
    const { title }: Partial<ProjectChanges> = req.body ?? {};
    if (typeof title !== "string") {
        res.status(400).json({ error: "Title must be a string." });
        return;
    }

    const { rowCount } = await pool.query(
        "UPDATE prose.projects SET title = $1 WHERE project_id = $2", [title, req.params.projectId]
    );
    res.sendStatus(rowCount ? 204 : 404);
});

// The project's threads, and their nodes, go with it (ON DELETE CASCADE).
projectsRouter.delete("/:projectId", async (req, res) => {
    const { rowCount } = await pool.query(
        "DELETE FROM prose.projects WHERE project_id = $1", [req.params.projectId]
    );
    res.sendStatus(rowCount ? 204 : 404);
});

projectsRouter.get("/:projectId/threads", async (req, res) => {
    const { rows } = await pool.query<Thread>(
        `SELECT thread_id, title,
                COALESCE(
                    json_agg(json_build_object('node_id', node_id, 'body', body) ORDER BY position)
                        FILTER (WHERE node_id IS NOT NULL),
                    '[]'
                ) AS nodes
         FROM prose.threads
         LEFT JOIN prose.nodes USING (thread_id)
         WHERE project_id = $1
         GROUP BY thread_id
         ORDER BY thread_id`,
        [req.params.projectId],
    );
    res.json(rows);
});

projectsRouter.post("/:projectId/threads", async (req, res) => {
    // Inserts nothing if the project doesn't exist.
    const { rows } = await pool.query<Thread>(
        `INSERT INTO prose.threads (project_id)
         SELECT project_id FROM prose.projects WHERE project_id = $1
         RETURNING thread_id, title, '[]'::json AS nodes`,
        [req.params.projectId],
    );
    if (rows.length === 0) {
        res.sendStatus(404);
        return;
    }

    res.status(201).json(rows[0]);
});

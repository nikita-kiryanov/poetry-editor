import { Router } from "express";
import type { NewNode, PlotNode, ThreadChanges } from "../../../shared/types.js";
import { pool, withTransaction } from "../db.js";

export const threadsRouter = Router();

threadsRouter.patch("/:threadId", async (req, res) => {
    const { title }: Partial<ThreadChanges> = req.body ?? {};
    if (typeof title !== "string") {
        res.status(400).json({ error: "Title must be a string." });
        return;
    }

    const { rowCount } = await pool.query(
        "UPDATE prose.threads SET title = $1 WHERE thread_id = $2", [title, req.params.threadId]
    );
    res.sendStatus(rowCount ? 204 : 404);
});

// The thread's nodes go with it (ON DELETE CASCADE).
threadsRouter.delete("/:threadId", async (req, res) => {
    const { rowCount } = await pool.query(
        "DELETE FROM prose.threads WHERE thread_id = $1", [req.params.threadId]
    );
    res.sendStatus(rowCount ? 204 : 404);
});

threadsRouter.post("/:threadId/nodes", async (req, res) => {
    const { after_node_id: afterNodeId }: Partial<NewNode> = req.body ?? {};
    if (afterNodeId !== null && !Number.isInteger(afterNodeId)) {
        res.status(400).json({ error: "after_node_id must be a node id or null." });
        return;
    }

    const node = await withTransaction(async (client) => {
        // Locking the thread keeps concurrent changes to its order from interleaving.
        const { rowCount } = await client.query(
            "SELECT 1 FROM prose.threads WHERE thread_id = $1 FOR UPDATE", [req.params.threadId]
        );
        if (!rowCount)
            return null;

        let position = 0;
        if (afterNodeId !== null) {
            const { rows } = await client.query<{ position: number }>(
                "SELECT position FROM prose.nodes WHERE node_id = $1 AND thread_id = $2",
                [afterNodeId, req.params.threadId],
            );
            if (rows.length === 0)
                return null;

            position = rows[0].position + 1;
        }

        // The unique (thread_id, position) constraint is deferred, so this shift may pass
        // through duplicates.
        await client.query(
            `UPDATE prose.nodes SET position = position + 1
             WHERE thread_id = $1 AND position >= $2`,
            [req.params.threadId, position],
        );
        const { rows } = await client.query<PlotNode>(
            "INSERT INTO prose.nodes (thread_id, position) VALUES ($1, $2) RETURNING node_id, body",
            [req.params.threadId, position],
        );
        return rows[0];
    });
    if (!node) {
        res.sendStatus(404);
        return;
    }

    res.status(201).json(node);
});

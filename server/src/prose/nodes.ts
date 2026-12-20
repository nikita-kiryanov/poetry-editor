import { Router } from "express";
import type { NodeChanges } from "../../../shared/types.js";
import { pool, withTransaction } from "../db.js";

export const nodesRouter = Router();

nodesRouter.patch("/:nodeId", async (req, res) => {
    const { body }: Partial<NodeChanges> = req.body ?? {};
    if (typeof body !== "string") {
        res.status(400).json({ error: "Body must be a string." });
        return;
    }

    const { rowCount } = await pool.query(
        "UPDATE prose.nodes SET body = $1 WHERE node_id = $2", [body, req.params.nodeId]
    );
    res.sendStatus(rowCount ? 204 : 404);
});

nodesRouter.delete("/:nodeId", async (req, res) => {
    const deleted = await withTransaction(async (client) => {
        // Locks the node's thread, as inserting a node does.
        await client.query(
            `SELECT 1 FROM prose.threads JOIN prose.nodes USING (thread_id)
             WHERE node_id = $1
             FOR UPDATE OF threads`,
            [req.params.nodeId],
        );
        const { rows } = await client.query<{ thread_id: number; position: number }>(
            "DELETE FROM prose.nodes WHERE node_id = $1 RETURNING thread_id, position",
            [req.params.nodeId],
        );
        if (rows.length === 0)
            return false;

        // Closes the gap, so a thread's positions stay 0, 1, 2 and so on.
        await client.query(
            "UPDATE prose.nodes SET position = position - 1 WHERE thread_id = $1 AND position > $2",
            [rows[0].thread_id, rows[0].position],
        );
        return true;
    });
    res.sendStatus(deleted ? 204 : 404);
});

import { useState } from "react";
import type { PlotNode } from "../../../shared/types.js";
import { ConfirmButton } from "../ConfirmButton";
import { useDeleteNode, useUpdateNode } from "./api";

interface NodeCardProps {
    projectId: number;
    threadId: number;
    node: PlotNode;
}

export function NodeCard({ projectId, threadId, node }: NodeCardProps) {
    const updateNode = useUpdateNode(projectId, threadId, node.node_id);
    const deleteNode = useDeleteNode(projectId, threadId, node.node_id);
    const [body, setBody] = useState(node.body);

    function save() {
        if (body !== node.body)
            updateNode.mutate({ body });
    }

    return (
        <div className="node">
            <textarea className="node-body" value={body} onBlur={save}
                      onChange={(event) => setBody(event.target.value)} />
            <div className="node-actions">
                <ConfirmButton label="Delete" className="delete-button" confirmLabel="Delete"
                               questions={["Delete this node?"]} confirmClassName="danger"
                               onConfirm={() => deleteNode.mutate()} />
            </div>
        </div>
    );
}

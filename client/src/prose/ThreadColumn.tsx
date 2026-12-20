import { Fragment } from "react";
import type { Thread } from "../../../shared/types.js";
import { ConfirmButton } from "../ConfirmButton";
import { TitleInput } from "../TitleInput";
import { useDeleteThread, useInsertNode, useUpdateThread } from "./api";
import { NodeCard } from "./NodeCard";

interface ThreadProps {
    projectId: number;
    thread: Thread;
}

export function ThreadColumn({ projectId, thread }: ThreadProps) {
    const insertNode = useInsertNode(projectId, thread.thread_id);
    const lastIndex = thread.nodes.length - 1;

    return (
        <section className="thread">
            <ThreadTitle projectId={projectId} thread={thread} />
            <div className="nodes">
                <Link connects={false} onInsert={() => insertNode.mutate(null)} />
                {thread.nodes.map((node, index) => (
                    <Fragment key={node.node_id}>
                        <NodeCard projectId={projectId} threadId={thread.thread_id} node={node} />
                        <Link connects={index < lastIndex}
                              onInsert={() => insertNode.mutate(node.node_id)} />
                    </Fragment>
                ))}
            </div>
        </section>
    );
}

const deleteThreadQuestions = [
    "Delete this thread?", "All of its nodes will be deleted too. Are you sure?",
];

function ThreadTitle({ projectId, thread }: ThreadProps) {
    const updateThread = useUpdateThread(projectId, thread.thread_id);
    const deleteThread = useDeleteThread(projectId, thread.thread_id);

    return (
        <header className="thread-header">
            <TitleInput className="thread-title" initialTitle={thread.title}
                        onSave={(title) => updateThread.mutate({ title })} />
            <ConfirmButton label="Delete" questions={deleteThreadQuestions} confirmLabel="Delete"
                           className="delete-button" confirmClassName="danger"
                           onConfirm={() => deleteThread.mutate()} />
        </header>
    );
}

// The space above, between or below nodes, where a node can be inserted. Between two nodes it
// carries the line that connects them.
function Link({ connects, onInsert }: { connects: boolean; onInsert: () => void }) {
    return (
        <div className={connects ? "link connects" : "link"}>
            <button className="insert-button" onClick={onInsert} aria-label="Add node">+</button>
        </div>
    );
}

import { useEffect, useState, type SubmitEvent } from "react";

const statusDisplayMs = 1500;

const buttonLabels = {
    idle: "Commit",
    committed: "Committed!",
    error: "Error!",
};

type CommitStatus = keyof typeof buttonLabels;

interface CommitBarProps {
    isCommitting: boolean;
    onCommit: (message: string) => Promise<void>;
}

export function CommitBar({ isCommitting, onCommit }: CommitBarProps) {
    const [message, setMessage] = useState("");
    const [status, setStatus] = useState<CommitStatus>("idle");

    useEffect(() => {
        if (status === "idle")
            return;

        const timer = setTimeout(() => setStatus("idle"), statusDisplayMs);
        return () => clearTimeout(timer);
    }, [status]);

    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isCommitting)
            return;

        try {
            await onCommit(message);
            setMessage("");
            setStatus("committed");
        }
        catch {
            setStatus("error");
        }
    }

    return (
        <form className="commit-bar" onSubmit={handleSubmit}>
            <input
                className="commit-message"
                placeholder="Commit message (optional)"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
            />
            <button type="submit" className={`primary ${status}`} disabled={isCommitting}>
                {isCommitting
                    ? <span className="spinner" aria-label="Committing" />
                    : buttonLabels[status]}
            </button>
        </form>
    );
}

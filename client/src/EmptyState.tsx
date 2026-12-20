interface EmptyStateProps {
    // What the sidebar lists, such as "poem".
    noun: string;
    onCreate: () => void;
}

export function EmptyState({ noun, onCreate }: EmptyStateProps) {
    return (
        <div className="empty-state">
            <img className="empty-state-icon" src="/favicon.svg" alt="" />
            <h2>No {noun} selected</h2>
            <p>Pick a {noun} from the sidebar, or start a new one.</p>
            <button className="primary" onClick={onCreate}>New {noun}</button>
        </div>
    );
}

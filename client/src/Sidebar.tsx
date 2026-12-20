export type Mode = "poetry" | "prose";

const modeLabels: Record<Mode, string> = { poetry: "Poetry", prose: "Prose" };

// The parts of the sidebar that are the same in every mode.
export interface SidebarFrame {
    mode: Mode;
    onModeChange: (mode: Mode) => void;
    onLogout: () => void;
}

export interface SidebarItem {
    id: number;
    title: string;
}

interface SidebarProps extends SidebarFrame {
    // What the list holds, such as "poem".
    noun: string;
    items: SidebarItem[];
    selectedId: number | null;
    onSelect: (id: number) => void;
    onCreate: () => void;
}

export function Sidebar(
    { mode, onModeChange, onLogout, noun, items, selectedId, onSelect, onCreate }: SidebarProps
) {
    return (
        <aside className="sidebar">
            <div className="mode-switch">
                {(Object.keys(modeLabels) as Mode[]).map((itemMode) => (
                    <button key={itemMode} className={itemMode === mode ? "selected" : ""}
                            onClick={() => onModeChange(itemMode)}>
                        {modeLabels[itemMode]}
                    </button>
                ))}
            </div>
            <button className="sidebar-new primary" onClick={onCreate}>New {noun}</button>
            <ul className="sidebar-list">
                {items.map((item) => (
                    <li key={item.id}>
                        <button
                            className={item.id === selectedId ? "selected" : undefined}
                            onClick={() => onSelect(item.id)}
                        >
                            {item.title || "Untitled"}
                        </button>
                    </li>
                ))}
            </ul>
            <button className="sidebar-logout" onClick={onLogout}>Log out</button>
        </aside>
    );
}

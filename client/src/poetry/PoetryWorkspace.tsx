import type { ContentWidth } from "../contentWidth";
import { EmptyState } from "../EmptyState";
import { Sidebar, type SidebarFrame } from "../Sidebar";
import { WidthHandle } from "../WidthHandle";
import { useCreatePoem, usePoems } from "./api";
import { PoemEditor } from "./PoemEditor";

interface PoetryWorkspaceProps {
    frame: SidebarFrame;
    width: ContentWidth;
    selectedId: number | null;
    onSelect: (poemId: number | null) => void;
}

export function PoetryWorkspace({ frame, width, selectedId, onSelect }: PoetryWorkspaceProps) {
    const { data: poems = [] } = usePoems();
    const createPoem = useCreatePoem();

    async function handleCreate() {
        const poem = await createPoem.mutateAsync();
        onSelect(poem.poem_id);
    }

    const items = poems.map((poem) => ({ id: poem.poem_id, title: poem.title }));

    return (
        // On narrow screens has-selection switches between the poem list and the editor.
        <div className={selectedId === null ? "app" : "app has-selection"} style={width.style}>
            <Sidebar {...frame} noun="poem" items={items} selectedId={selectedId}
                     onSelect={onSelect} onCreate={handleCreate} />
            <main className="main">
                {selectedId === null ? (
                    <EmptyState noun="poem" onCreate={handleCreate} />
                ) : (
                    <>
                        {/* Only shown on narrow screens, where the list is hidden. */}
                        <button className="back-button" onClick={() => onSelect(null)}>
                            ‹ Poems
                        </button>
                        <PoemEditor
                            key={selectedId}
                            poemId={selectedId}
                            onDeleted={() => onSelect(null)}
                        />
                        <WidthHandle onResize={width.onResize} />
                    </>
                )}
            </main>
        </div>
    );
}

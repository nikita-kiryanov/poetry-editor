import type { ContentWidth } from "../contentWidth";
import { EmptyState } from "../EmptyState";
import { Sidebar, type SidebarFrame } from "../Sidebar";
import { WidthHandle } from "../WidthHandle";
import { useCreateProject, useProjects } from "./api";
import { Board } from "./Board";

interface ProseWorkspaceProps {
    frame: SidebarFrame;
    width: ContentWidth;
    selectedId: number | null;
    onSelect: (projectId: number | null) => void;
}

export function ProseWorkspace({ frame, width, selectedId, onSelect }: ProseWorkspaceProps) {
    const { data: projects = [] } = useProjects();
    const createProject = useCreateProject();
    const selectedProject = projects.find((project) => project.project_id === selectedId);
    const items = projects.map((project) => ({ id: project.project_id, title: project.title }));

    async function handleCreate() {
        const project = await createProject.mutateAsync();
        onSelect(project.project_id);
    }

    return (
        // On narrow screens has-selection switches between the project list and the board.
        <div className={selectedProject ? "app has-selection" : "app"} style={width.style}>
            <Sidebar {...frame} noun="project" items={items} selectedId={selectedId}
                     onSelect={onSelect} onCreate={handleCreate} />
            <main className="main">
                {selectedProject ? (
                    <>
                        {/* Only shown on narrow screens, where the list is hidden. */}
                        <button className="back-button" onClick={() => onSelect(null)}>
                            ‹ Projects
                        </button>
                        <Board key={selectedProject.project_id} project={selectedProject}
                               onDeleted={() => onSelect(null)} />
                        <WidthHandle onResize={width.onResize} />
                    </>
                ) : (
                    <EmptyState noun="project" onCreate={handleCreate} />
                )}
            </main>
        </div>
    );
}

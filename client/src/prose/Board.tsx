import type { Project } from "../../../shared/types.js";
import { ConfirmButton } from "../ConfirmButton";
import { MenuButton } from "../MenuButton";
import { TitleInput } from "../TitleInput";
import { useCreateThread, useDeleteProject, useThreads, useUpdateProject } from "./api";
import { ThreadColumn } from "./ThreadColumn";

const deleteQuestions = [
    "Delete this project?", "All of its threads and nodes will be deleted too. Are you sure?",
    "This can't be undone. Really delete it?",
];

interface BoardProps {
    project: Project;
    onDeleted: () => void;
}

export function Board({ project, onDeleted }: BoardProps) {
    const { data: threads = [] } = useThreads(project.project_id);
    const createThread = useCreateThread(project.project_id);
    const updateProject = useUpdateProject(project.project_id);
    const deleteProject = useDeleteProject(project.project_id);

    async function handleDelete() {
        await deleteProject.mutateAsync();
        onDeleted();
    }

    return (
        <div className="project-view">
            <div className="title-row">
                <TitleInput className="project-title" initialTitle={project.title}
                            onSave={(title) => updateProject.mutate({ title })} />
                <MenuButton label="More actions">
                    {() => (
                        <ConfirmButton label="Delete project" className="menu-item"
                                       questions={deleteQuestions} confirmLabel="Delete"
                                       confirmClassName="danger" disabled={deleteProject.isPending}
                                       onConfirm={handleDelete} />
                    )}
                </MenuButton>
            </div>
            <div className="board-panel">
                <div className="board">
                    {threads.map((thread) => (
                        <ThreadColumn key={thread.thread_id} projectId={project.project_id}
                                      thread={thread} />
                    ))}
                    <div className="new-thread">
                        <button className="primary" onClick={() => createThread.mutate()}>
                            New thread
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

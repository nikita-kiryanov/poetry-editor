import { useEffect, useRef, useState } from "react";
import type { PoemDetail } from "../../../shared/types.js";
import {
    useCommitVersion,
    useDeletePoem,
    useDropDraft,
    usePoem,
    useUpdatePoem,
    useVersion,
    useVersions,
} from "./api";
import { CommitBar } from "./CommitBar";
import { ConfirmButton } from "../ConfirmButton";
import { ReadOnlyTextEditor, TextEditor, useTextEditor } from "./Editor";
import { FormatButtons } from "./FormatButtons";
import { MenuButton } from "../MenuButton";
import { TitleInput } from "../TitleInput";
import { VersionPager } from "./VersionPager";

const saveDelayMs = 1000;

interface PoemEditorProps {
    poemId: number;
    onDeleted: () => void;
}

// The text editor is created with the poem's text, so it waits for the poem to load.
export function PoemEditor({ poemId, onDeleted }: PoemEditorProps) {
    const { data: poem } = usePoem(poemId);
    if (!poem)
        return null;

    return <LoadedPoemEditor poem={poem} onDeleted={onDeleted} />;
}

interface LoadedPoemEditorProps {
    poem: PoemDetail;
    onDeleted: () => void;
}

function LoadedPoemEditor({ poem, onDeleted }: LoadedPoemEditorProps) {
    const poemId = poem.poem_id;
    const { data: versions = [] } = useVersions(poemId);
    const [viewedIndex, setViewedIndex] = useState<number | null>(null);
    const viewedVersionId = viewedIndex === null ? null : versions[viewedIndex].version_id;
    const { data: viewedVersion } = useVersion(poemId, viewedVersionId);
    const updatePoem = useUpdatePoem(poemId);
    const commitVersion = useCommitVersion(poemId);
    const dropDraft = useDropDraft(poemId);
    const deletePoem = useDeletePoem(poemId);
    const initialBody = poem.draft_body ?? poem.latest_version_body ?? "";
    const [isEdited, setIsEdited] = useState(poem.draft_body !== null);
    const editedBody = useRef<string | null>(null);
    const pendingBody = useRef<string | null>(null);
    const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const draftEditor = useTextEditor({ initialHtml: initialBody, onChange: handleChange });

    function cancelPendingSave() {
        clearTimeout(saveTimer.current);
        pendingBody.current = null;
    }

    function flushSave() {
        if (pendingBody.current !== null)
            updatePoem.mutate({ draft_body: pendingBody.current });

        cancelPendingSave();
    }

    function handleChange(body: string) {
        setIsEdited(true);
        editedBody.current = body;
        pendingBody.current = body;
        clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(flushSave, saveDelayMs);
    }

    // The commit clears the draft, so any pending autosave is folded into it.
    async function handleCommit(message: string) {
        cancelPendingSave();
        const body = editedBody.current ?? initialBody;
        await commitVersion.mutateAsync({ body, message });
        // Text typed while the commit was in flight is a new draft.
        setIsEdited(editedBody.current !== body);
    }

    // The editor is reset first, so anything typed while the drop is in flight is a new draft.
    function handleDropEdits() {
        cancelPendingSave();
        draftEditor.commands.setContent(poem.latest_version_body ?? "", { emitUpdate: false });
        editedBody.current = null;
        setIsEdited(false);
        dropDraft.mutate();
    }

    // A pending autosave would only fail against the deleted poem, so it is dropped.
    async function handleDelete() {
        cancelPendingSave();
        await deletePoem.mutateAsync();
        onDeleted();
    }

    // Save unsaved text when switching to another poem.
    useEffect(() => flushSave, []);

    const isViewingVersion = viewedIndex !== null;

    return (
        <div className="poem-editor">
            <div className="title-row">
                <TitleInput
                    className="poem-title"
                    initialTitle={poem.title}
                    onSave={(title) => updatePoem.mutate({ title })}
                />
                <MenuButton label="More actions">
                    {(closeMenu) => (
                        <>
                            <ConfirmButton
                                label="Drop edits"
                                className="menu-item"
                                questions={["Drop all edits?"]}
                                confirmLabel="Drop"
                                confirmClassName="danger"
                                disabled={!isEdited || commitVersion.isPending}
                                onConfirm={() => {
                                    closeMenu();
                                    handleDropEdits();
                                }}
                            />
                            <ConfirmButton
                                label="Delete poem"
                                className="menu-item"
                                questions={["Delete this poem and all its versions?"]}
                                confirmLabel="Delete"
                                confirmClassName="danger"
                                disabled={deletePoem.isPending}
                                onConfirm={handleDelete}
                            />
                        </>
                    )}
                </MenuButton>
            </div>
            <div className="editor-panel">
                <div className="toolbar">
                    <VersionPager
                        versions={versions}
                        isEdited={isEdited}
                        viewedIndex={viewedIndex}
                        onView={setViewedIndex}
                    />
                    {!isViewingVersion && <FormatButtons editor={draftEditor} />}
                </div>
                {/* Stays mounted while viewing versions, keeping unsaved text and undo history. */}
                <TextEditor editor={draftEditor} hidden={isViewingVersion} />
                {isViewingVersion && viewedVersion && (
                    <ReadOnlyTextEditor key={viewedVersion.version_id} html={viewedVersion.body} />
                )}
            </div>
            {!isViewingVersion && (
                <CommitBar isCommitting={commitVersion.isPending} onCommit={handleCommit} />
            )}
        </div>
    );
}

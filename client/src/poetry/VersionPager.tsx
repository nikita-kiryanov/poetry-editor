import type { PoemVersion } from "../../../shared/types.js";

interface VersionPagerProps {
    versions: PoemVersion[];
    isEdited: boolean;
    // Index into versions, or null for the editable text.
    viewedIndex: number | null;
    onView: (index: number | null) => void;
}

// Pages through the old versions, the current (latest) version and the edited text. Without
// edits the editable text is the current version, so the current version is not shown twice.
export function VersionPager({ versions, isEdited, viewedIndex, onView }: VersionPagerProps) {
    const currentIndex = versions.length - 1;
    const lastViewableIndex = isEdited ? currentIndex : currentIndex - 1;

    function goBack() {
        onView(viewedIndex === null ? lastViewableIndex : viewedIndex - 1);
    }

    function goForward() {
        if (viewedIndex === null)
            return;

        onView(viewedIndex === lastViewableIndex ? null : viewedIndex + 1);
    }

    return (
        <div className="version-pager">
            <button
                onClick={goBack}
                disabled={viewedIndex === 0 || (viewedIndex === null && lastViewableIndex < 0)}
                aria-label="Older version"
            >
                ‹
            </button>
            <VersionLabel versions={versions} isEdited={isEdited} viewedIndex={viewedIndex} />
            <button onClick={goForward} disabled={viewedIndex === null} aria-label="Newer version">
                ›
            </button>
            <VersionMeta versions={versions} isEdited={isEdited} viewedIndex={viewedIndex} />
        </div>
    );
}

type VersionInfoProps = Omit<VersionPagerProps, "onView">;

function VersionLabel({ versions, isEdited, viewedIndex }: VersionInfoProps) {
    if (viewedIndex === null) {
        return isEdited
            ? <span className="version-label edited">Edited</span>
            : <span className="version-label">Current</span>;
    }

    if (viewedIndex === versions.length - 1)
        return <span className="version-label">Current</span>;

    return (
        <span className="version-label viewing">
            Version {viewedIndex + 1} of {versions.length}
        </span>
    );
}

function VersionMeta({ versions, viewedIndex }: VersionInfoProps) {
    if (viewedIndex === null) {
        const count = versions.length;
        return <span className="version-meta">{count} {count === 1 ? "version" : "versions"}</span>;
    }

    return <span className="version-meta">{versions[viewedIndex].message}</span>;
}

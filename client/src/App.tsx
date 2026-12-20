import { useState } from "react";
import { useLogout, useSession } from "./api";
import { useContentWidth } from "./contentWidth";
import { LoginPage } from "./LoginPage";
import { PoetryWorkspace } from "./poetry/PoetryWorkspace";
import { ProseWorkspace } from "./prose/ProseWorkspace";
import type { Mode } from "./Sidebar";

export function App() {
    const { data: session } = useSession();
    if (!session)
        return null;

    return session.authenticated ? <Workspace /> : <LoginPage />;
}

function Workspace() {
    const logout = useLogout();
    const [mode, setMode] = useState<Mode>("poetry");
    // Kept here, so each mode's selection and the column width survive a switch of mode.
    const [selectedPoemId, setSelectedPoemId] = useState<number | null>(null);
    const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
    const width = useContentWidth();
    const frame = { mode, onModeChange: setMode, onLogout: () => logout.mutate() };

    return mode === "poetry"
        ? <PoetryWorkspace frame={frame} width={width} selectedId={selectedPoemId}
                           onSelect={setSelectedPoemId} />
        : <ProseWorkspace frame={frame} width={width} selectedId={selectedProjectId}
                          onSelect={setSelectedProjectId} />;
}

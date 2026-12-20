// API contract shared by client and server. Field names match the database columns.

export interface Session {
    authenticated: boolean;
}

export interface LoginCredentials {
    username: string;
    password: string;
}

export interface Poem {
    poem_id: number;
    title: string;
}

export interface PoemDetail extends Poem {
    draft_body: string | null;
    latest_version_body: string | null;
}

export type PoemChanges = Partial<Pick<PoemDetail, "title" | "draft_body">>;

export interface PoemVersion {
    version_id: number;
    poem_id: number;
    message: string | null;
    created_at: string;
}

export interface PoemVersionDetail extends PoemVersion {
    body: string;
}

export interface NewPoemVersion {
    body: string;
    message: string;
}

export interface Project {
    project_id: number;
    title: string;
}

export interface ProjectChanges {
    title: string;
}

export interface PlotNode {
    node_id: number;
    body: string;
}

export interface Thread {
    thread_id: number;
    title: string;
    // In thread order, top to bottom.
    nodes: PlotNode[];
}

export interface ThreadChanges {
    title: string;
}

export interface NewNode {
    // The node the new one goes right after, or null to put it first in the thread. Naming a
    // neighbour rather than an index keeps the order right even if an earlier write failed.
    after_node_id: number | null;
}

export interface NodeChanges {
    body: string;
}

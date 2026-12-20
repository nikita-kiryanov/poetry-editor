import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import type {
    NewNode, NodeChanges, PlotNode, Project, ProjectChanges, Thread, ThreadChanges,
} from "../../../shared/types.js";
import { request, sendJson } from "../api";

// Writes to one project run one at a time, so they reach the server in the order they were made.
// Each write updates the cache as soon as it is made, even while it waits its turn, so the cache
// always shows the board as it will be once every queued write has run.
function projectWriteScope(projectId: number) {
    return { id: `project-${projectId}` };
}

function threadsKey(projectId: number) {
    return ["project", projectId, "threads"];
}

// A failed write leaves the cache showing a change the server never made, so the board is
// reloaded to show what the server has. The reload waits until every queued write to the project
// has run, so it can't miss changes still on their way to the server.
const projectsToReload = new Set<number>();

function reloadWhenIdle(queryClient: QueryClient, projectId: number) {
    const scopeId = projectWriteScope(projectId).id;
    // Queued writes are pending too, and so is the write being settled.
    const pendingWrites = queryClient.getMutationCache().findAll({
        status: "pending",
        predicate: (mutation) => mutation.options.scope?.id === scopeId,
    });
    if (!projectsToReload.has(projectId) || pendingWrites.length > 1)
        return;

    projectsToReload.delete(projectId);
    return queryClient.invalidateQueries({ queryKey: threadsKey(projectId) });
}

// Shared by every write to a project.
function projectWriteOptions(queryClient: QueryClient, projectId: number) {
    return {
        scope: projectWriteScope(projectId),
        onError: () => {
            projectsToReload.add(projectId);
        },
        onSettled: () => reloadWhenIdle(queryClient, projectId),
    };
}

// A new node is cached at once under a temporary negative id, and keeps it there, so a node being
// edited isn't re-created when the server's id arrives. Requests swap in the server's id, which
// is known by the time they run, since a project's writes run in order.
let lastTemporaryNodeId = 0;
const serverNodeIds = new Map<number, number>();

function serverNodeId(nodeId: number) {
    return serverNodeIds.get(nodeId) ?? nodeId;
}

function setCachedThreads(
    queryClient: QueryClient, projectId: number, update: (threads: Thread[]) => Thread[]
) {
    queryClient.setQueryData<Thread[]>(
        threadsKey(projectId), (threads) => threads && update(threads)
    );
}

function setCachedThread(
    queryClient: QueryClient, projectId: number, threadId: number,
    update: (thread: Thread) => Thread
) {
    setCachedThreads(queryClient, projectId, (threads) => threads.map(
        (thread) => thread.thread_id === threadId ? update(thread) : thread
    ));
}

function setCachedNodes(
    queryClient: QueryClient, projectId: number, threadId: number,
    update: (nodes: PlotNode[]) => PlotNode[]
) {
    setCachedThread(
        queryClient, projectId, threadId, (thread) => ({ ...thread, nodes: update(thread.nodes) })
    );
}

export function useProjects() {
    return useQuery({
        queryKey: ["projects"],
        queryFn: () => request<Project[]>("/projects"),
    });
}

export function useCreateProject() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => request<Project>("/projects", { method: "POST" }),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projects"] }),
    });
}

export function useUpdateProject(projectId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        ...projectWriteOptions(queryClient, projectId),
        mutationFn: (changes: ProjectChanges) => request<void>(
            `/projects/${projectId}`, sendJson("PATCH", changes)
        ),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projects"] }),
    });
}

export function useDeleteProject(projectId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        ...projectWriteOptions(queryClient, projectId),
        mutationFn: () => request<void>(`/projects/${projectId}`, { method: "DELETE" }),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projects"] }),
    });
}

export function useThreads(projectId: number) {
    return useQuery({
        queryKey: threadsKey(projectId),
        queryFn: () => request<Thread[]>(`/projects/${projectId}/threads`),
        // This client is the only writer, and saves update the cache directly.
        staleTime: Infinity,
    });
}

// New threads always go last, so one is cached only once the server has created it.
export function useCreateThread(projectId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        ...projectWriteOptions(queryClient, projectId),
        mutationFn: () => request<Thread>(`/projects/${projectId}/threads`, { method: "POST" }),
        onSuccess: (thread) => setCachedThreads(
            queryClient, projectId, (threads) => [...threads, thread]
        ),
    });
}

export function useUpdateThread(projectId: number, threadId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        ...projectWriteOptions(queryClient, projectId),
        mutationFn: (changes: ThreadChanges) => request<void>(
            `/threads/${threadId}`, sendJson("PATCH", changes)
        ),
        onMutate: (changes) => setCachedThread(
            queryClient, projectId, threadId, (thread) => ({ ...thread, ...changes })
        ),
    });
}

export function useDeleteThread(projectId: number, threadId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        ...projectWriteOptions(queryClient, projectId),
        mutationFn: () => request<void>(`/threads/${threadId}`, { method: "DELETE" }),
        onMutate: () => setCachedThreads(
            queryClient, projectId, (threads) => threads.filter(
                (thread) => thread.thread_id !== threadId
            )
        ),
    });
}

// Takes the node the new one goes after, or null to put it first.
export function useInsertNode(projectId: number, threadId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        ...projectWriteOptions(queryClient, projectId),
        mutationFn: (afterNodeId: number | null) => {
            const newNode: NewNode = {
                after_node_id: afterNodeId === null ? null : serverNodeId(afterNodeId),
            };
            return request<PlotNode>(`/threads/${threadId}/nodes`, sendJson("POST", newNode));
        },
        onMutate: (afterNodeId) => {
            const temporaryId = --lastTemporaryNodeId;
            setCachedNodes(queryClient, projectId, threadId, (nodes) => {
                const index = afterNodeId === null
                    ? 0
                    : nodes.findIndex((node) => node.node_id === afterNodeId) + 1;
                const node = { node_id: temporaryId, body: "" };
                return [...nodes.slice(0, index), node, ...nodes.slice(index)];
            });
            return { temporaryId };
        },
        onSuccess: (node, _afterNodeId, { temporaryId }) => {
            serverNodeIds.set(temporaryId, node.node_id);
        },
    });
}

export function useUpdateNode(projectId: number, threadId: number, nodeId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        ...projectWriteOptions(queryClient, projectId),
        mutationFn: (changes: NodeChanges) => request<void>(
            `/nodes/${serverNodeId(nodeId)}`, sendJson("PATCH", changes)
        ),
        onMutate: (changes) => setCachedNodes(
            queryClient, projectId, threadId, (nodes) => nodes.map(
                (node) => node.node_id === nodeId ? { ...node, ...changes } : node
            )
        ),
    });
}

export function useDeleteNode(projectId: number, threadId: number, nodeId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        ...projectWriteOptions(queryClient, projectId),
        mutationFn: () => request<void>(`/nodes/${serverNodeId(nodeId)}`, { method: "DELETE" }),
        onMutate: () => setCachedNodes(
            queryClient, projectId, threadId, (nodes) => nodes.filter(
                (node) => node.node_id !== nodeId
            )
        ),
    });
}

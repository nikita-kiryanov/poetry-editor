import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import type {
    NewPoemVersion, Poem, PoemChanges, PoemDetail, PoemVersion, PoemVersionDetail,
} from "../../../shared/types.js";
import { request, sendJson } from "../api";

// Writes to one poem run one at a time, so an older save can never land after a newer one.
function poemWriteScope(poemId: number) {
    return { id: `poem-${poemId}` };
}

function setCachedChanges(queryClient: QueryClient, poemId: number, changes: Partial<PoemDetail>) {
    queryClient.setQueryData<PoemDetail>(["poem", poemId], (poem) => poem && { ...poem, ...changes });
}

export function usePoems() {
    return useQuery({
        queryKey: ["poems"],
        queryFn: () => request<Poem[]>("/poems"),
    });
}

export function useCreatePoem() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => request<Poem>("/poems", { method: "POST" }),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["poems"] }),
    });
}

export function usePoem(poemId: number) {
    return useQuery({
        queryKey: ["poem", poemId],
        queryFn: () => request<PoemDetail>(`/poems/${poemId}`),
        // This client is the only writer, and saves update the cache directly.
        staleTime: Infinity,
    });
}

export function useUpdatePoem(poemId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        scope: poemWriteScope(poemId),
        mutationFn: (changes: PoemChanges) => request<void>(
            `/poems/${poemId}`,
            sendJson("PATCH", changes),
        ),
        onMutate: (changes) => setCachedChanges(queryClient, poemId, changes),
        onSuccess: (_result, changes) => {
            if (changes.title !== undefined)
                return queryClient.invalidateQueries({ queryKey: ["poems"] });
        },
    });
}

export function useDropDraft(poemId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        scope: poemWriteScope(poemId),
        mutationFn: () => request<void>(`/poems/${poemId}/draft`, { method: "DELETE" }),
        onMutate: () => setCachedChanges(queryClient, poemId, { draft_body: null }),
    });
}

export function useDeletePoem(poemId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        scope: poemWriteScope(poemId),
        mutationFn: () => request<void>(`/poems/${poemId}`, { method: "DELETE" }),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["poems"] }),
    });
}

export function useVersions(poemId: number) {
    return useQuery({
        queryKey: ["poem", poemId, "versions"],
        queryFn: () => request<PoemVersion[]>(`/poems/${poemId}/versions`),
    });
}

export function useVersion(poemId: number, versionId: number | null) {
    return useQuery({
        queryKey: ["poem", poemId, "versions", versionId],
        queryFn: () => request<PoemVersionDetail>(`/poems/${poemId}/versions/${versionId}`),
        enabled: versionId !== null,
        // Versions never change once committed.
        staleTime: Infinity,
    });
}

export function useCommitVersion(poemId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        scope: poemWriteScope(poemId),
        mutationFn: (version: NewPoemVersion) => request<PoemVersion>(
            `/poems/${poemId}/versions`,
            sendJson("POST", version),
        ),
        onMutate: ({ body }) => setCachedChanges(
            queryClient, poemId, { draft_body: null, latest_version_body: body }
        ),
        onSuccess: () => queryClient.invalidateQueries({
            queryKey: ["poem", poemId, "versions"],
            exact: true,
        }),
    });
}

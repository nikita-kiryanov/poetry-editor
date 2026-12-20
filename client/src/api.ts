import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { LoginCredentials, Session } from "../../shared/types.js";

// Empty in production, where the server serves the client and requests are same-origin.
const baseUrl: string = import.meta.env.VITE_API_URL ?? "";

// Thrown on 401, so the app can return to the login page when the login has expired.
export class UnauthorizedError extends Error {}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
    // "include" sends the login cookie in development, where the API is another origin.
    const response = await fetch(baseUrl + path, { credentials: "include", ...init });
    if (response.status === 401)
        throw new UnauthorizedError(`${init?.method ?? "GET"} ${path} needs a login`);

    if (!response.ok)
        throw new Error(`${init?.method ?? "GET"} ${path} failed with ${response.status}`);

    if (response.status === 204)
        return undefined as T;

    return response.json();
}

export function sendJson(method: string, data: unknown): RequestInit {
    return {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
    };
}

export function useSession() {
    return useQuery({
        queryKey: ["session"],
        queryFn: () => request<Session>("/session"),
        // Changes only by logging in or out, or by a 401, all of which update it directly.
        staleTime: Infinity,
    });
}

export function useLogin() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (credentials: LoginCredentials) => request<void>(
            "/login",
            sendJson("POST", credentials),
        ),
        onSuccess: () => queryClient.setQueryData<Session>(["session"], { authenticated: true }),
    });
}

export function useLogout() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => request<void>("/logout", { method: "POST" }),
        onSuccess: () => {
            queryClient.clear();
            queryClient.setQueryData<Session>(["session"], { authenticated: false });
        },
    });
}

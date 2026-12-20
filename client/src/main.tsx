import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import type { Session } from "../../shared/types.js";
import { UnauthorizedError } from "./api";
import { App } from "./App";
import "./styles.css";

// Any 401 means the login is gone, so the app falls back to the login page.
function handleError(error: Error) {
    if (error instanceof UnauthorizedError)
        queryClient.setQueryData<Session>(["session"], { authenticated: false });
}

const queryClient = new QueryClient({
    queryCache: new QueryCache({ onError: handleError }),
    mutationCache: new MutationCache({ onError: handleError }),
    defaultOptions: {
        queries: {
            // Retrying a 401 can't help.
            retry: (failureCount, error) => !(error instanceof UnauthorizedError) && failureCount < 3,
        },
    },
});

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <QueryClientProvider client={queryClient}>
            <App />
        </QueryClientProvider>
    </StrictMode>,
);

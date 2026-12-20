import { useState, type SubmitEvent } from "react";
import { UnauthorizedError, useLogin } from "./api";

export function LoginPage() {
    const login = useLogin();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");

    function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        login.mutate({ username, password });
    }

    const errorMessage = login.error instanceof UnauthorizedError
        ? "Wrong username or password."
        : "Couldn't log in. Try again.";

    return (
        <div className="login-page">
            <form className="login-form" onSubmit={handleSubmit}>
                <img className="login-icon" src="/favicon.svg" alt="" />
                <h1>Writing</h1>
                <input
                    placeholder="Username"
                    autoComplete="username"
                    autoFocus
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                />
                <input
                    type="password"
                    placeholder="Password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                />
                {login.isError && <p className="login-error">{errorMessage}</p>}
                <button type="submit" className="primary" disabled={login.isPending}>Log in</button>
            </form>
        </div>
    );
}

function required(name: string) {
    const value = process.env[name];
    if (!value)
        throw new Error(`Missing required environment variable: ${name}`);

    return value;
}

export const config = {
    port: Number(process.env.PORT ?? 3001),
    isProduction: process.env.NODE_ENV === "production",
    sessionSecret: required("SESSION_SECRET"),
    loginUsername: required("LOGIN_USERNAME"),
    loginPassword: required("LOGIN_PASSWORD"),
    // Development only: the Vite dev server is a different origin from this one.
    // In production the client is served from here, so no CORS is needed.
    corsOrigin: process.env.CORS_ORIGIN,
};

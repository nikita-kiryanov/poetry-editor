import { createHash, timingSafeEqual } from "node:crypto";
import { Router, type CookieOptions, type RequestHandler } from "express";
import type { LoginCredentials, Session } from "../../shared/types.js";
import { config } from "./config.js";

// The login is a signed cookie rather than a server-side session, so it survives restarts
// (every deploy restarts the server). Changing SESSION_SECRET logs out every device.
const cookieName = "session";
const cookieValue = "authenticated";

const cookieOptions: CookieOptions = {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: "lax",
    signed: true,
};

// Browsers cap cookie lifetime at 400 days.
const maxAgeMs = 400 * 24 * 60 * 60 * 1000;

// Hashing first gives equal-length buffers, which timingSafeEqual requires.
function safeEqual(a: string, b: string) {
    const hashA = createHash("sha256").update(a).digest();
    const hashB = createHash("sha256").update(b).digest();
    return timingSafeEqual(hashA, hashB);
}

export const authRouter = Router();

authRouter.get("/session", (req, res) => {
    const session: Session = { authenticated: req.signedCookies[cookieName] === cookieValue };
    res.json(session);
});

authRouter.post("/login", (req, res) => {
    const { username, password }: Partial<LoginCredentials> = req.body ?? {};
    const isValid = typeof username === "string"
        && typeof password === "string"
        && safeEqual(username, config.loginUsername)
        && safeEqual(password, config.loginPassword);
    if (!isValid) {
        res.status(401).json({ error: "Wrong username or password." });
        return;
    }

    res.cookie(cookieName, cookieValue, { ...cookieOptions, maxAge: maxAgeMs });
    res.sendStatus(204);
});

authRouter.post("/logout", (_req, res) => {
    res.clearCookie(cookieName, cookieOptions);
    res.sendStatus(204);
});

export const requireAuth: RequestHandler = (req, res, next) => {
    if (req.signedCookies[cookieName] !== cookieValue) {
        res.sendStatus(401);
        return;
    }

    next();
};

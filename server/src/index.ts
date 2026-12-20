import { createApp } from "./app.js";
import { config } from "./config.js";

// Loopback only: in production nginx is the public entry point, so the app can't be
// reached around it.
createApp().listen(config.port, "127.0.0.1", () => {
    console.log(`Listening on http://127.0.0.1:${config.port}`);
});

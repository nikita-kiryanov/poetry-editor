# Writing

A web app for writing poems and keeping a version history of each one. It's like git, but with less friction: one linear history per poem, optional commit messages, and an easy way to page through
old versions.

It also has a prose mode for planning plots: each writing project is a board of plot threads, side by side, and each thread is a column of text nodes connected by a line.

## Features

- A sidebar listing your poems.
- A text editor with bold, italic and underline.
- Edits are saved automatically as a draft, so nothing is lost between commits.
- Commit the draft as a new version, with or without a message.
- Page back and forth through a poem's versions, or drop the draft to return to the latest version.
- Prose mode, switched to in the sidebar: projects, each with threads of plot nodes. Add a node above, between or below the others, and delete nodes, threads and projects after confirming. On a phone held upright, swipe sideways from one thread to the next.
- A single-user login, so the app can live on a public server.
- Installable as an app on phones and desktops.

## Requirements

- [Node.js](https://nodejs.org/)
- [PostgreSQL](https://www.postgresql.org/)

## Running locally

1. Install the dependencies:
   ```shell
   npm install
   ```
2. Create a `writing` database and run the scripts in `db/`. Each schema's `schema.sql` comes before its tables, and a table comes after the ones it refers to:
   1. `db/poetry/schema.sql`, then `tables/poems.sql` and `tables/poem_versions.sql`.
   2. `db/prose/schema.sql`, then `tables/projects.sql`, `tables/threads.sql` and `tables/nodes.sql`.
3. Copy `.env.example` to `.env` and fill it in: the database URL, the login username and password, and a long random `SESSION_SECRET`.
4. Start the server and the client:
   ```shell
   npm run dev
   ```
   Then open http://localhost:5173.

## Deploying

The server needs Node.js, PostgreSQL and nginx.

1. Create the database on the server as above.
2. In `RemoteAppDir`, create a `.env` with the database URL, login and session secret. Leave out `CORS_ORIGIN` and `VITE_API_URL`; in production the app serves the client itself.
3. Copy `deploy/writing.service` to `/etc/systemd/system/` on the server and enable it with `sudo systemctl enable writing`.
4. Set up nginx as described at the top of `deploy/nginx.conf`. HTTPS is required, because the login cookie is only sent over HTTPS in production.

To deploy, copy `scripts/.env.example` to `scripts/.env` and fill in the server details. Then run `scripts/push.ps1` (Windows) or `scripts/push.sh`. The script uploads the committed `HEAD`, copies the app's code into `RemoteAppDir`, installs the dependencies, builds the client and restarts the service. Uncommitted changes are not deployed.

## Backups

`scripts/backup.ps1` dumps the database on the server and downloads it into `LocalDest`, keeping the three newest backups. Restore one with `pg_restore` or pgAdmin.

## License

[MIT](LICENSE)

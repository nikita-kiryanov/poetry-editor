# Introduction

This will be a poetry versioning app.

# Features
- a mature, competent text editor.
- A sidebar with poems.
- Can easily create a versioning history of the poem. Like git, but less friction.
  + Commit message is optional.
  + Commit UI not a separate window.
  + No need for branching, just a simple, linear history.
  + Easy UI for paging back and forth in the version history.

## Prose: plot planner
Graphically manages multiple threads of plots. The sidebar switches between poetry and prose.
- Support different writing projects selectable in a sidebar.
- The direction of a thread is up to down.
- A node in the thread contains text.
- A node can be added before or after every node in the thread.
- Mobile view will show one thread at a time in portrait mode, with ability to page sideways. In
  landscape view multiple threads can be seen.
- Each thread has a title that is always visible at the top.
- Nodes are connected by a line.
- Can delete a node (use a confirm). Can delete a thread (use a double confirm). Can delete a project
  (use a triple confirm).

# Technologies
- PostgreSQL database
- Web technologies for UI
- Implementation that can just as easily live in Electron as in the browser.
- React app.
- Either Tailwind or vanilla CSS managed by you.
- Express.js backend.
- TipTap for the editor.
- TypeScript, not JavaScript.

# Project structure
- Database objects in a dedicated **db** folder, that contains separate folders for tables, views,
  functions, triggers, types. One file per object. SQL DDL same as how pgAdmin displays it.
- Database objects are divided into two schemas, **poetry** and **prose**, each with its own
  folder under **db**.

# Guidelines
- Simple, clean architecture and code. Don't implement extraneous features I never asked for.
<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Admin UI consistency

Use Roles and Admins as the reference for admin screens in every phase. Keep new admin routes in the shared `app/(admin)` layout. For list screens, reuse `AdminListHeader`, `DataTable`, `useCursorPagination` when the API returns cursors, and `TableActions` for row actions. Use the shared form components and brand colors for create and edit screens. Extend shared components when a new screen needs a reusable pattern.

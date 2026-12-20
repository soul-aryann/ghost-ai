# Progress Tracker

Update this file whenever the current phase, active feature, or implementation state changes.

## Current Phase

- Canvas ergonomics

## Current Goal

- Add floating canvas zoom/history controls and matching keyboard shortcuts.

## Completed

- Configured shadcn/ui with Tailwind 4 and generated Button, Card, Dialog, Input, Tabs, Textarea, and ScrollArea primitives.
- Installed lucide-react and added the shared `cn()` utility.
- Applied the dark theme at the document root and aligned shadcn font tokens with Geist.
- Added the editor navbar with a state-aware sidebar toggle and empty center/right sections.
- Added the floating, animated projects sidebar with My Projects and Shared empty states and a New Project action.
- Added a token-styled editor dialog layout pattern supporting title, description, content, and footer actions.
- Mounted the editor navbar and project sidebar through a shared interactive shell in the editor layout.
- Installed `@clerk/ui` and wrapped the root layout in `ClerkProvider` with Clerk's dark theme and app CSS-variable appearance tokens.
- Added minimal responsive sign-in and sign-up pages using Clerk's prebuilt components and an app-level two-panel presentation.
- Updated the auth layout to fill the viewport in equal-width panels, give the information panel a distinct surface, and apply the Geist font tokens to Clerk's forms.
- Added root `proxy.ts` protection with the Clerk sign-in/sign-up URL environment variables as public routes; all other matched routes require authentication.
- Let `/` reach its session-aware page redirect and set the configured local sign-in URL as the proxy's unauthenticated redirect target for protected routes.
- Redirected `/` to `/editor` for signed-in users and `/sign-in` otherwise.
- Added the editor route and placed Clerk's default `UserButton` in the editor navbar.
- Added the `/editor` home empty state and connected its New Project button to the Create Project dialog.
- Added a dedicated project dialog hook for mock project data, dialog/form state, loading state, slug previews, and local create/rename/delete updates.
- Added Create Project, Rename Project, and Delete Project dialogs; rename pre-fills and focuses the name input, and Enter submits the form.
- Added rename and delete actions to owned sidebar projects, kept shared projects action-free, wired the sidebar create action, and ensured the mobile backdrop closes the sidebar.
- Added the Project and ProjectCollaborator Prisma models with the specified fields, constraints, indexes, and cascade relation.
- Added a Prisma client singleton that selects Accelerate for `prisma+postgres://` URLs and the PostgreSQL adapter for direct database URLs.
- Formatted and validated the schema and generated Prisma Client 7.10.1.
- Created and applied the initial PostgreSQL migration.
- Added authenticated project list and create endpoints, plus owner-checked rename and delete endpoints.
- Routed `/api/*` through to its handlers so unauthenticated API calls receive JSON `401` responses; non-owner mutations return `403`.
- Wired the editor home page to server-fetch owned and shared projects and pass them into the editor shell.
- Replaced mock project dialog mutations with API-backed create, rename, and delete actions.
- Added room-ID project previews and aligned created project IDs with `/editor/[id]` workspace room IDs.
- Verified `npx tsc --noEmit` and `npm run build` pass for the editor home project wiring.
- Added an access helper for Clerk identity and owner/collaborator project checks.
- Added the workspace access-denied state for missing and unauthorized projects.
- Added the `/editor/[roomId]` server component and workspace layout shell.
- Added project-name and share/AI workspace navbar actions, existing project sidebar integration, and canvas/AI placeholders.
- Added current-room highlighting in the workspace project sidebar.
- Added owner/collaborator share-dialog access with collaborator listing.
- Added collaborator invite/remove API routes with server-side ownership checks.
- Added Clerk Backend user enrichment for collaborator names and avatars.
- Added project-link copy feedback and workspace navbar Share dialog integration.
- Added typed Liveblocks presence and user metadata definitions, a cached node client, deterministic cursor-color mapping, and project-access-authenticated room authorization.
- Added shared canvas types and replaced the workspace canvas placeholder with a Liveblocks RoomProvider/React Flow foundation.
- Matched the React Flow MiniMap and dot background palette to the neutral canvas surface.
- Added shared shape node types and sizes for the shape panel.
- Added a bottom draggable shape toolbar, canvas drop handling, Liveblocks node creation, and a basic custom canvas node renderer.
- Added proper CSS/SVG rendering for all canvas shape variants and shape drag previews.
- Added a selected-node floating predefined color toolbar, with collaborative node background/text color updates.
- Added all-side node connection handles, custom canvas edge rendering with arrows and hover/selection states, wider edge hit areas, and inline collaborative edge-label editing.
- Implemented canvas ergonomics controls for animated zoom/fit actions, Liveblocks undo/redo, keyboard shortcuts, editable-field shortcut filtering, and removed the MiniMap.

## In Progress

- None.

## Next Up

- Canvas and AI collaboration features.

## Open Questions

- Does logout from a signed-in browser return to `/sign-in` and reject a subsequent `/editor` visit? The reported `200` log alone does not establish a failure.

## Architecture Decisions

- shadcn theme tokens and root styles use the existing dark visual theme.
- Clerk owns the sign-in, sign-up, profile, and logout flows; application code only configures appearance and route integration.
- The editor shell is scoped to `/editor` so authentication screens remain form-focused.
- The home page owns signed-in and signed-out landing redirects; other protected paths redirect signed-out users to the configured local sign-in route.

## Session Notes

- TypeScript passed and a runtime class merge check confirmed `cn()` resolves conflicting Tailwind classes.
- `next build` could not complete because Next.js could not fetch Geist and Geist Mono from Google Fonts in the restricted network environment.
- Generated `components/ui/*` files were left unchanged after installation.
- Editor dialog styling reuses the existing shadcn `popover`, `border`, and `muted` theme tokens; generated UI primitives remain unchanged.
- `npx tsc --noEmit` passed. `npm run lint` reported no errors; it emitted four existing unused-variable warnings from `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`.
- `npx tsc --noEmit` passed after the Clerk auth changes.
- `npm run build` could not complete in this environment: the sandboxed run could not fetch Google Fonts; the network-enabled retry passed font loading but Turbopack panicked while spawning/binding its CSS worker and left the build process active. A webpack retry reported the existing build process was still active.
- The reported Clerk `invalidateCacheAction()` request is an internal cache-cookie invalidation action with a successful `200` response, not evidence of a logout failure. The route redirect issue discovered during verification was fixed; logout UI behavior remains unverified without a browser session.
- Project creation, rename, and deletion currently update only in-memory mock data; no API calls or persistence were added, as required by the project dialog spec.
- `npx tsc --noEmit` passed. `npm run lint` passed with no errors; it reports four existing unused-variable warnings in the repository's modernize hook. Replaced the auth page's root `<a>` with Next.js `<Link>` to clear its existing lint error.
- `npx prisma validate`, `npx prisma generate`, and `npx prisma migrate dev --name init_projects` passed. The first sandboxed migration attempt failed with an empty schema-engine error; retrying with network access applied migration `20261219141428_init_projects`. `npm run build` fetched Geist after network access was enabled but then hit a Turbopack worker spawn/bind panic; `npx next build --webpack` passed, including TypeScript and page generation.
- The webpack production build passed with both project API routes included, and `npx tsc --noEmit` passed. The default `npm run build` again hit the known Turbopack worker spawn/bind panic. `npm run lint` reports existing errors in `.agents/skills` sources and warnings elsewhere; no project API route errors were reported.
- Workspace shell implementation is scoped to `/editor/[roomId]`; canvas and sharing behavior remain placeholders.
- Workspace shell changes passed targeted ESLint, `npx next typegen && npx tsc --noEmit`, and `npx next build --webpack`.
- Share-dialog implementation is integrated with the workspace shell; API routes do not create a local user table.
- Share-dialog targeted ESLint and `npx next typegen && npx tsc --noEmit` passed; `npm run build` passed.
- Liveblocks setup passed `npx tsc --noEmit` and `npm run build`; the runtime auth route requires `LIVEBLOCKS_SECRET_KEY` to be configured.
- Base canvas implementation passed `npx tsc --noEmit`.
- The MiniMap/background palette adjustment passed `npx tsc --noEmit` and `npm run build`.
- Shape panel implementation passed `npx tsc --noEmit` and `npm run build`.
- Fixed canvas shape drops so the custom node renderer preserves and visibly renders the dragged shape instead of defaulting every node to a rectangle.
- Wired drag-over/drop directly on React Flow, aligned canvas/container backgrounds, removed canvas card styling, and increased dotted-background visibility.
- Canvas issue fixes passed `npx tsc --noEmit` and `npm run build`.
- Node shape rendering and drag-preview implementation passed `npx tsc --noEmit` and `npm run build`.
- Edge behavior implementation passed `npx tsc --noEmit` and `npm run build`.
- Canvas ergonomics implementation uses the React Flow instance for viewport actions and Liveblocks history hooks for undo/redo.

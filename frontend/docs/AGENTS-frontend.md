# Agent rules for the frontend (read before every task)

You work in a React 19 + TypeScript + Vite project in the folder `frontend/` of the repository.
You implement ONE task at a time. The task text tells you which files to create or edit.

## Hard rules

1. Only create or edit the files the task lists as editable. Never touch any other file.
2. Always write files with their full path exactly as aider lists them, starting with `frontend/`,
   e.g. `frontend/src/components/home/Hero.tsx`. Never a bare file name, never a path without `frontend/`.
3. Never edit these given files: `src/index.css`, `src/main.tsx`, `src/api/*`, `src/components/map/topology.ts`,
   `src/components/map/sprites.tsx`, `src/components/map/Pulse.tsx`, `src/components/homelab/gaugeMath.ts`, `src/fx/*`, `src/components/terminal/commands.ts`,
   `src/hooks/useVisitors.ts`, `src/hooks/usePageLoadMs.ts`, `src/hooks/useDeployTimeline.ts`, `src/components/layout/footerText.ts`,
   `src/components/deploys/deploys.ts`, `src/components/deploys/Rocket.tsx`,
   `src/hooks/useProject.ts`, `src/components/projects/projectText.ts`,
   `src/hooks/useCv.ts`, `src/hooks/useUptime.ts`, `src/components/homelab/uptimeView.ts`,
   `src/components/admin/useProjectClicks.ts`, `src/components/admin/useCvAdmin.ts`, `src/pages/*.css`, `src/components/admin/*.css`,
   `vite.config.ts`, `package.json`. Import from them instead.
4. Do not add npm packages. Use only React, `react-router`, `@tanstack/react-query` and what the given files export.
5. Styling: use ONLY the CSS classes that exist in `src/index.css`. No inline styles, except where the task shows one.
   No CSS files, no CSS-in-JS, no Tailwind.
6. Copy the JSX in the task's "Markup" block exactly: same elements, same classNames, same Swedish text.
   Your job is to fill in the data and the logic around it.
7. Keep everything that already exists in a file you edit. Add, don't replace, unless the task says "replace".
8. TypeScript is strict: use `import type` for types, no unused variables or imports, no `any`, no `enum`.
9. Function components with named props interfaces. `export default` for page/section components,
   named exports where the task says so.
10. All visible text is Swedish, exactly as written in the task. Code identifiers and comments in English.

## Project facts

- Router: `react-router` v7. Import `Link`, `Routes`, `Route`, `useParams` from `'react-router'` (NOT `react-router-dom`).
- Data fetching: `useQuery` from `@tanstack/react-query`. API functions are in `src/api/client.ts`.
- API types are in `src/api/types.ts` (`Project`, `HomelabSummary`, `HomelabNode`, `DeployHistory`, `Deploy`).
- An example of the homelab API response is in `docs/homelab-summary.example.json`.

## When the build fails

The build (`npm run build`) runs TypeScript first. Read the error, fix only that, keep the rest.

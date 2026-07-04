# Architecture

## Monorepo

- `apps/web`: Next.js App Router frontend
- `apps/api`: NestJS REST API
- `packages/ui`: shared presentational components
- `packages/types`: shared TypeScript contracts
- `prisma`: schema and migrations

## Backend modules

- `auth`
- `users`
- `workspaces`
- `members`
- `projects`
- `tasks`
- `comments`
- `attachments`
- `notifications`

## Design rules

- Keep API code feature-based under `modules/`
- Keep shared cross-cutting concerns in `common/`
- Keep DB access behind Prisma service and feature services
- Keep frontend code grouped by feature, not by page only

# Project Management System

Monorepo scaffold for a mid-level team project management app using:

- `Next.js` for `apps/web`
- `NestJS` for `apps/api`
- `Prisma` + `PostgreSQL`
- `JWT` auth with refresh-token-ready structure
- `S3` or `Cloudinary` for attachments

## Structure

```text
project-management-system/
├─ apps/
│  ├─ web/
│  └─ api/
├─ packages/
│  ├─ ui/
│  └─ types/
├─ prisma/
├─ docs/
├─ docker-compose.yml
├─ package.json
└─ .env.example
```

## Run

1. Install dependencies
2. Start Postgres with `docker compose up -d`
3. Copy `.env.example` to `.env`
4. Run Prisma migrations
5. Seed demo data
6. Start `apps/api`
7. Start `apps/web`

Suggested commands:

```bash
npm install
docker compose up -d
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run dev:api
npm run dev:web
```

## Notes

- This workspace is scaffolded only. Node packages were not installed in this environment.

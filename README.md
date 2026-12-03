# NestJS Template

A small NestJS API that shows how this project is organised, with a complete working example (Notes). Click **Use this template** on GitHub to start your own copy.

It pairs with [nextjs-template](https://github.com/koushikpuppala/nextjs-template), which has a page for the Notes example.

## What is included

- NestJS 12 (Express, ESM), routes under `/api/v1`
- PostgreSQL with Prisma 7 (schema, migration and seed included)
- Redis cache with versioned invalidation (never breaks a request if Redis is down)
- One response shape for success and errors, request ids, structured logging
- DTO validation, an example API key guard, a file storage example
- Health endpoints: liveness and readiness
- Biome, Vitest and Supertest (unit tests and API tests against real PostgreSQL and Redis)
- A Dockerfile that applies migrations on start, and GitHub Actions for tests, CodeQL and more
- `AGENTS.md` for AI coding tools, with `CLAUDE.md` pointing to it

## Getting started

You need Node, pnpm and Docker.

```bash
pnpm install
cp .env.example .env
docker compose up -d --wait         # PostgreSQL and Redis
pnpm db:generate                    # builds the Prisma client
pnpm db:migrate:dev                 # creates the tables
pnpm db:seed                        # optional: three example notes
pnpm start:dev
```

Try it:

```bash
curl http://localhost:8080/api/health/ready
curl -X POST http://localhost:8080/api/v1/notes -H 'content-type: application/json' -d '{"title":"Hello"}'
curl http://localhost:8080/api/v1/notes
```

## The Notes example

| Method and path                             | Does                                          |
| ------------------------------------------- | --------------------------------------------- |
| `GET /api/v1/notes?page=1&limit=20&search=` | list, newest first, paged, cached in Redis    |
| `GET /api/v1/notes/:id`                     | one note, 404 if missing                      |
| `POST /api/v1/notes`                        | create (`title` required, `content` optional) |
| `PATCH /api/v1/notes/:id`                   | change the title or content                   |
| `DELETE /api/v1/notes/:id`                  | delete                                        |
| `GET /api/health`                           | liveness (no dependencies)                    |
| `GET /api/health/ready`                     | readiness (checks PostgreSQL and Redis)       |

Every response has the same shape:

```json
{
	"message": "Notes fetched successfully.",
	"statusCode": 200,
	"timestamp": "2026-12-03T12:00:00.000Z",
	"endpoint": "GET /api/v1/notes",
	"requestId": "V1StGXR8_Z5jdHi6B-myT",
	"result": [{ "id": "…", "title": "Hello", "content": null }],
	"count": 1,
	"pagination": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

Errors keep the same shape with `"error": true` and a `message` that says what was wrong.

## How the code is organised

```
src/
  main.ts, bootstrap.ts     start the app / set up everything a request passes through
  app.module.ts             root module
  config/                   every environment setting, typed
  database/                 Prisma client as a Nest provider
  redis/                    Redis client and the cache
  modules/                  one folder per feature (notes, health)
  types/                    every shared type
  common/
    context/                the request id, available anywhere during a request
    decorators/             @Message, @Public, @ReqContext
    filters/                turns every error into the standard response
    guards/                 API key check
    interceptors/           wraps results in the standard response, logs requests
    logger/                 one logger for the whole app
    middlewares/            request id, request context
    service/                shared services (paging)
    storage/                file storage example
    utils/                  small pure helpers
prisma/                     schema.prisma (generator, connection), schema/ (one file per model), migrations, seed
test/                       API tests
```

Read `src/modules/notes` first: it is the smallest complete feature (controller → service → Prisma + Redis).

## Add your own feature

1. Add a model in its own file, `prisma/schema/thing.prisma` (copy `note.prisma`), then run `pnpm db:migrate:dev --name add_thing`.
2. Copy `src/modules/notes` to `src/modules/thing` and rename things.
3. Import the new module in `src/app.module.ts`.
4. Add tests beside the service and in `test/`.

## Scripts

| Script                                      | Does                                                           |
| ------------------------------------------- | -------------------------------------------------------------- |
| `pnpm start:dev`                            | run in watch mode                                              |
| `pnpm build` / `pnpm start:prod`            | compile to `dist/` and run it                                  |
| `pnpm test`                                 | unit tests                                                     |
| `pnpm test:e2e`                             | API tests (needs `docker compose up -d --wait` and migrations) |
| `pnpm check` / `pnpm lint:fix`              | lint and format                                                |
| `pnpm db:generate`                          | build the Prisma client (after install and schema changes)     |
| `pnpm db:migrate:dev` / `db:migrate:deploy` | create and apply migrations / apply them in production         |
| `pnpm db:seed` / `db:studio`                | example data / browse the database                             |

## Settings

Everything comes from environment variables, listed in `.env.example`. `API_KEY` is optional: when set, every route except health needs the header `x-api-key`.

## Docker

```bash
docker build -t nestjs-template .
docker run -p 8080:8080 -e DATABASE_URL=postgresql://… -e REDIS_URL=redis://… nestjs-template
```

The container runs `prisma migrate deploy` before it starts. Set `RUN_MIGRATIONS=false` to skip that.

## Releases

Releases are automatic. Every merge to `master` runs [semantic-release](https://semantic-release.gitbook.io), which reads the commit messages and picks the next version:

| Commit or PR title                          | Release                |
| ------------------------------------------- | ---------------------- |
| `fix: ...` or `perf: ...`                   | patch (1.2.0 to 1.2.1) |
| `feat: ...`                                 | minor (1.2.0 to 1.3.0) |
| `feat!: ...` or a `BREAKING CHANGE:` footer | major (1.2.0 to 2.0.0) |
| `docs`, `chore`, `ci`, `test`, `refactor`   | no release             |

It then updates `CHANGELOG.md` and the version in `package.json`, tags the commit (`v1.2.0`) and creates a [GitHub Release](https://github.com/koushikpuppala/nestjs-template/releases) with the notes. Pull request titles must follow Conventional Commits (the `PR Title` check enforces it), so the title you write is the release note.

"Use this template" always copies the latest `master`. To start from an older version, download that release's source from the Releases page.

## After you create a repo from this template

1. Change `name`, `repository`, `bugs` and `author` in `package.json`, and the copyright line in `LICENSE`.
2. Replace the Notes example with your own feature, or keep it as a reference.
3. Replace `ApiKeyGuard` with real authentication.
4. Update `AGENTS.md` so it describes your project.
5. Remove the release tooling, or keep it for your own project: `release.config.mjs`, `.github/workflows/release.yml`, `CHANGELOG.md`, and the `semantic-release` packages in `package.json`. The workflow only runs in `koushikpuppala/nestjs-template`, so it does nothing in your copy until you change that line.

## License

[MIT](LICENSE)

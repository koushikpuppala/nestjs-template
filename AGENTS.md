# NestJS Template

## Stack

- **Language / Runtime**: TypeScript 6 (the Nest CLI does not support 7 yet), Node (pinned in the Dockerfile)
- **Framework**: NestJS 12 on Express, ESM only (relative imports end in `.js`)
- **Database**: PostgreSQL 17 through Prisma 7 with the `@prisma/adapter-pg` driver adapter. Schema split into files: `prisma/schema.prisma` (generator and connection) and one file per model in `prisma/schema/`
- **Cache**: Redis through `ioredis`. The cache fails open: a Redis outage never breaks a request
- **Validation**: `class-validator` and `class-transformer` through a global `ValidationPipe`
- **Tooling**: Biome (lint and format), Vitest and Supertest, Docker Compose for local PostgreSQL and Redis
- **Package manager**: pnpm 12, `savePrefix: '~'` and install script permissions in `pnpm-workspace.yaml`, `packageManager` pinned in `package.json`

## Commands

```bash
pnpm install
cp .env.example .env                  # first time only
docker compose up -d --wait           # local PostgreSQL and Redis
pnpm db:generate                      # build the Prisma client (not committed): after install and after schema edits
pnpm db:migrate:dev --name <change>   # create and apply a migration
pnpm db:seed                          # optional example data
pnpm start:dev                        # watch mode on PORT (8080 by default)
pnpm build
pnpm test                             # unit tests, *.spec.ts beside the code
pnpm test:e2e                         # test/*.e2e-spec.ts, needs the compose services and migrations applied
pnpm check                            # biome check (lint and format)
pnpm lint:fix

# Docker image (listens on 8080, applies migrations on start)
docker build -t nestjs-template .
docker run -p 8080:8080 -e DATABASE_URL=... -e REDIS_URL=... nestjs-template
```

CI (`.github/workflows/test.yml`) runs lint, build and unit tests, API tests against PostgreSQL and Redis, a Docker build, a dependency audit and a secret scan on every pull request. PR titles must follow Conventional Commits (`pr-title.yml`).

## Folder map

| Folder                            | Holds                                                                                                                                                    |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/main.ts`, `src/bootstrap.ts` | `main.ts` creates the app and listens. `bootstrap.ts` (`configureApp`) sets up everything a request passes through, shared with the e2e tests            |
| `src/app.module.ts`               | root module: infrastructure first, then feature modules                                                                                                  |
| `src/config`                      | `Configuration`: every environment setting, read once and typed                                                                                          |
| `src/database`                    | Prisma client as a provider (`DatabaseService`) and helpers that read Prisma error codes                                                                 |
| `src/redis`                       | `RedisService` (ioredis wrapper) and `CacheService` (`remember`, versioned invalidation)                                                                 |
| `src/modules`                     | one folder per feature: controller, service, module and `dto/`. `notes` is the worked example, `health` has liveness and readiness                       |
| `src/types`                       | every shared type: API response shapes, request context, log entries, Express request fields                                                             |
| `src/common`                      | shared request plumbing, see below                                                                                                                       |
| `prisma/`                         | `schema.prisma` (generator and connection only), `schema/` (one `<model>.prisma` file per model), `migrations/`, `seed.ts`. Config in `prisma.config.ts` |
| `docker/`                         | `entrypoint.sh`: runs `prisma migrate deploy`, then starts the app                                                                                       |
| `test/`                           | end to end tests that call the real app over HTTP                                                                                                        |

`src/common` holds: `context` (AsyncLocalStorage for the request id), `decorators` (`@Message`, `@Public`, `@ReqContext`), `filters` (global exception filter), `guards` (API key guard), `interceptors` (response wrapper, request logger), `logger` (`LoggerService`), `middlewares` (request id, request context), `service` (`PaginationService`), `storage` (file storage example) and `utils` (`redact`, `parseTrustProxy`).

## Request flow

1. Middlewares give the request an id and store request facts (`RequestIdMiddleware`, `RequestContextMiddleware`), then helmet and CORS.
2. `ApiKeyGuard` checks `x-api-key` when `API_KEY` is set. `@Public()` skips it.
3. `ValidationPipe` checks the body and query against the DTO class. Unknown fields are rejected.
4. The controller calls the service. The service uses `DatabaseService` (Prisma) and `CacheService` (Redis).
5. `ResponseInterceptor` wraps the result as `{ message, statusCode, timestamp, endpoint, requestId, result, count, pagination }`. `LoggerInterceptor` logs one line.
6. If anything throws, `GlobalExceptionFilter` answers with the same shape and `error: true`.

## Add a feature

1. Add a model in its own file, `prisma/schema/<thing>.prisma` (copy `note.prisma`), then `pnpm db:migrate:dev --name add_<thing>` (this also regenerates the client).
2. Copy `src/modules/notes` to `src/modules/<thing>` and rename. Change the DTOs, the service queries and the controller routes.
3. Import the new module in `src/app.module.ts`.
4. Cache lists with `CacheService.remember` and call `invalidate` after every write, as `NotesService` does.
5. Add `*.spec.ts` beside the service and an `*.e2e-spec.ts` in `test/`.

## Rules

- Biome formats: tabs, single quotes, no semicolons, 100 columns, trailing commas. Run `pnpm check` before committing.
- Never use `any`. Prefer small single purpose modules and classes (SOLID).
- Use arrow functions (`const x = () => {}`), not the `function` keyword (Biome plugin `no-function-declaration`). Class methods are fine.
- Declare shared types in `src/types` and import them with `import type` (Biome plugin `no-local-type-declaration`; exempt: tests, `src/types`, generated code). DTOs are classes and are fine where they are.
- All routes sit under `/api`. Feature routes are versioned (`/api/v1/...`). Health routes use `VERSION_NEUTRAL` and stay at `/api/health`.
- Keep `GET /api/health` cheap and free of dependencies: the Docker `HEALTHCHECK` calls it. Database and Redis checks belong in `/api/health/ready`.
- Read settings only through `Configuration`. Add each new setting to `.env.example` too.
- Controllers stay thin: read the request, call a service, return data. Business logic and database access live in the service.
- Validate every body and query with a DTO class. Do not turn `useImportType` on in Biome: Nest dependency injection needs value imports.
- Never log raw requests, headers or tokens. `LoggerService` redacts known sensitive keys, but pass only what you need.
- One model per file in `prisma/schema/`, named after the model in kebab case (`project-gallery.prisma`). Keep `schema.prisma` to the generator and datasource. Models follow the `note.prisma` conventions: `uuid(7)` ids with `@db.Uuid`, camelCase fields mapped to snake_case columns with `@map`, and named indexes (`map: "note_created_at_index"`).
- Database changes go through Prisma migrations. Never edit `src/generated` (rebuilt by `pnpm db:generate`) or a migration that has been applied.
- Tests live beside the source (`*.spec.ts`); API level tests go in `test/`.
- Secrets live in `.env*` files, never commit or print them.
- The Dockerfile builds with `pnpm@12.26.0`, which must stay equal to `packageManager`.

## Gotchas

- Run `pnpm db:generate` after `pnpm install` and after every schema change. Build, tests and lint need the generated client in `src/generated`.
- `prisma` and `@prisma/client` must stay on the same version. `prisma` is a dependency (not a dev dependency) because the Docker entrypoint runs `prisma migrate deploy`.
- pnpm refuses releases younger than a day (`minimumReleaseAge`). Do not add `minimumReleaseAgeExclude` entries to get around it: wait a day or pin the previous version.
- `pnpm-workspace.yaml` holds an `overrides` floor for a vulnerable transitive package (`effect`, pulled in by Prisma). Add an entry when `pnpm audit` flags a transitive package, and drop it once the parent depends on the fixed version.
- `ioredis` is ESM only: `import { Redis } from 'ioredis'`, not a default import.
- A list read from the cache is JSON, so its dates are strings. Clients get JSON either way.
- `PORT` defaults to 8080 so the app does not clash with the Next.js template on 3000.
- `pnpm test:e2e` uses the database in `DATABASE_URL` and empties the `notes` table. Do not point it at data you want to keep.

## Context files

- [src/common/AGENTS.md](src/common/AGENTS.md) (shared request plumbing: context, decorators, filters, guards, interceptors, logger, middlewares, service, storage, utils)
- [prisma/AGENTS.md](prisma/AGENTS.md) (schema files, model conventions, migrations, seed and the generated client)

## NestJS

This app's version of NestJS is likely newer than what you know. https://docs.nestjs.com/llms.txt indexes its documentation, with a markdown page per chapter.

The official NestJS agent skills are installed with `npx @nestjs/skills add --agent all`, which also updates them: the mistakes agents make in Nest apps, with recipes checked on the released packages. An agent loads a skill when a task matches it.

Nest has first-party packages for these, so check them before adding another library or writing your own:

- Databases: [`@nestjs/typeorm`](https://docs.nestjs.com/data/typeorm.md), [`@nestjs/drizzle`](https://docs.nestjs.com/data/drizzle.md), [`@nestjs/mongoose`](https://docs.nestjs.com/data/mongodb.md), [`@nestjs/sequelize`](https://docs.nestjs.com/data/sequelize.md).
- OpenAPI: [`@nestjs/swagger`](https://docs.nestjs.com/openapi/introduction.md). GraphQL: [`@nestjs/graphql`](https://docs.nestjs.com/graphql/quick-start.md). WebSockets: [`@nestjs/websockets`](https://docs.nestjs.com/websockets/gateways.md). Microservices: [`@nestjs/microservices`](https://docs.nestjs.com/microservices/basics.md).
- Sign-in: [`@nestjs/authentication`](https://docs.nestjs.com/security/authentication.md). Permissions: [`@nestjs/authorization`](https://docs.nestjs.com/security/authorization.md). Rate limiting: [`@nestjs/throttler`](https://docs.nestjs.com/security/rate-limiting.md).
- Configuration: [`@nestjs/config`](https://docs.nestjs.com/application/configuration.md). Caching: [`@nestjs/cache-manager`](https://docs.nestjs.com/data/caching.md). Health checks: [`@nestjs/terminus`](https://docs.nestjs.com/reliability/terminus.md). Events inside the app: [`@nestjs/event-emitter`](https://docs.nestjs.com/application/events.md).
- Email: [`@nestjs/mail`](https://docs.nestjs.com/application/mail.md). Files, S3 included: [`@nestjs/storage`](https://docs.nestjs.com/application/file-storage.md). Translations: [`@nestjs/i18n`](https://docs.nestjs.com/application/i18n.md).
- Retries, timeouts and circuit breakers: [`@nestjs/resilience`](https://docs.nestjs.com/reliability/resilience.md).
- Idempotency keys: [`@nestjs/idempotency`](https://docs.nestjs.com/reliability/idempotency.md). Transactional outbox: [`@nestjs/outbox`](https://docs.nestjs.com/reliability/outbox.md). Sending and receiving webhooks: [`@nestjs/webhooks`](https://docs.nestjs.com/http/webhooks.md).
- Queues: [`@nestjs/bullmq`](https://docs.nestjs.com/application/queues.md). Scheduled jobs: [`@nestjs/schedule`](https://docs.nestjs.com/application/task-scheduling.md).
- Running a scheduled job on one instance, and locks: [`@nestjs/locks`](https://docs.nestjs.com/reliability/locks.md). Processes that take days: [`@nestjs/workflows`](https://docs.nestjs.com/reliability/workflows.md).
- Language models, tools and agents: [`@nestjs/ai`](https://docs.nestjs.com/ai/overview.md). MCP servers: [`@nestjs/mcp`](https://docs.nestjs.com/mcp/overview.md).

Validation works with Zod, Valibot, ArkType or any other Standard Schema library, with no classes or decorator metadata: `StandardSchemaValidationPipe` with `@Body({ schema })` or `@Param('id', { schema })` (https://docs.nestjs.com/application/validation.md). `class-validator` still works, through `ValidationPipe`.

`NodeAdapter` from `@nestjs/platform-node` is the fastest HTTP adapter, ahead of Fastify (https://docs.nestjs.com/http/performance.md).

A route handler can return a web `Response`, a `ReadableStream` or an async generator, and Nest streams it as it's produced (https://docs.nestjs.com/http/streaming-responses.md).

Nest's packages are ESM only, and this project is ESM too: relative imports end in `.js`, `__dirname` doesn't exist (use `import.meta.dirname`), and tests run on Vitest, so mocks are `vi.fn()`, not `jest.fn()`.

In this project, see the folder map and request flow above. Vitest runs the tests (`pnpm test`, `pnpm test:e2e`).

When a task says how to test, follow it. When it says nothing, cover the behaviour you change with focused tests rather than adding broad e2e suites.

# Common

## Overview

Shared request plumbing that applies to every request: how a request gets an id, who may call it, what shape the answer has, and how errors and logs look. `CommonModule` registers the global pieces, so feature modules never wire them up themselves.

## Key files

| File                                 | Owns                                                                                                      |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| common.module.ts                     | registers the filter, guard and interceptors app wide, and exports `PaginationService` and storage        |
| context/requestContext.ts            | `AsyncLocalStorage` holding the request id, so any code can read it with `getRequestId()`                 |
| middlewares/                         | `RequestIdMiddleware` (id and start time) and `RequestContextMiddleware` (ip, user agent)                 |
| decorators/                          | `@Message` sets the success message, `@Public` skips the API key guard, `@ReqContext` reads request facts |
| guards/apiKey.guard.ts               | example guard: checks `x-api-key` when `API_KEY` is set                                                   |
| interceptors/response.interceptor.ts | wraps every result in the standard response body                                                          |
| interceptors/logger.interceptor.ts   | logs one line per successful request                                                                      |
| filters/globalException.filter.ts    | turns every error into the same body with `error: true`                                                   |
| logger/logger.service.ts             | the one logger, also used for Nest's own messages                                                         |
| service/pagination.service.ts        | `resolve` (page to skip and take) and `build` (rows to `Paginated<T>`)                                    |
| storage/storage.service.ts           | example file storage on local disk under `STORAGE_DIR`                                                    |
| utils/                               | `redact` (hides secrets in logs) and `parseTrustProxy`                                                    |

## Request flow

1. Middlewares give the request an id and store request facts (`RequestIdMiddleware`, `RequestContextMiddleware`), then helmet and CORS.
2. `ApiKeyGuard` checks `x-api-key` when `API_KEY` is set. `@Public()` skips it.
3. `ValidationPipe` checks the body and query against the DTO class. Unknown fields are rejected.
4. The controller calls the service. The service uses `DatabaseService` (Prisma) and `CacheService` (Redis).
5. `ResponseInterceptor` wraps the result as `{ message, statusCode, timestamp, endpoint, requestId, result, count, pagination }`. `LoggerInterceptor` logs one line.
6. If anything throws, `GlobalExceptionFilter` answers with the same shape and `error: true`.

## Conventions

- Global pieces register in `common.module.ts` with `APP_FILTER`, `APP_GUARD` and `APP_INTERCEPTOR`, so they can inject services. Middlewares are the exception: `bootstrap.ts` adds them with `app.use(new X().use)`, so a middleware's `use` must not rely on `this`.
- Interceptors run in the order listed on the way in and in reverse on the way out. Keep `LoggerInterceptor` before `ResponseInterceptor`.
- Controllers return plain data. A list method returns `Paginated<T>` (`{ data, pagination }`) and the response interceptor fills `result`, `count` and `pagination`. Never build the response body by hand.
- Throw Nest `HttpException` subclasses for expected errors (`NotFoundException` and so on). The filter formats them and joins validation messages into one line.
- The logger takes a message, then in any order an `Error`, a context name (string) and a meta object: `logger.error('Could not save', error, 'NotesService', { noteId })`.
- Put anything that may hold secrets through `redact` before it is logged. Add new key patterns to `SENSITIVE_KEY`.
- Read per request data from `requestContextStorage` (or `getRequestId()`), never from a module level variable.
- Shared types used here live in `src/types`, not in these files.
- `StorageService` keeps the same method names if you swap local disk for S3 or similar, so callers do not change.

## Gotchas

- `RequestContextMiddleware` reads `req.requestId`, so it must be added after `RequestIdMiddleware` in `bootstrap.ts`.
- `ApiKeyGuard` lets everything through when `API_KEY` is empty. That suits local development. Replace it with real authentication before you ship.
- `LoggerInterceptor` skips paths that start with `/api/health`. Change both if you move the health routes.
- The filter hides the text of any 5xx error from the client on purpose. Read the log (it has the stack) to find the cause.
- `StorageService` refuses keys that climb out of the storage folder (`../x`). Keep that check if you rewrite it.

_Drafted by /audit from the repo, worth a quick human pass. Edit freely: once a line stops matching this draft, later runs treat it as curated and will flag rather than overwrite it._

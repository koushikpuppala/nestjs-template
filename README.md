# NestJS Template

A basic NestJS API to start new projects from. Click **Use this template** on GitHub to create your own copy.

## What is included

- NestJS 12 (Express, ESM) with a global `ValidationPipe` and the `/api` prefix
- `GET /api/health` liveness endpoint
- Biome for lint and format, with a rule that prefers arrow functions
- Vitest for unit tests and Supertest for API tests
- A multi stage Dockerfile (non root user, `tini`, `HEALTHCHECK`)
- GitHub Actions: tests, PR title check, CodeQL, dependency review, Dependabot
- `AGENTS.md` for AI coding tools, with `CLAUDE.md` pointing to it

## Getting started

```bash
pnpm install
cp .env.example .env
pnpm start:dev
```

Open <http://localhost:3000/api> and <http://localhost:3000/api/health>.

## Scripts

| Script            | Does                  |
| ----------------- | --------------------- |
| `pnpm start:dev`  | Run in watch mode     |
| `pnpm build`      | Compile to `dist/`    |
| `pnpm start:prod` | Run the compiled app  |
| `pnpm test`       | Unit tests            |
| `pnpm test:e2e`   | API tests             |
| `pnpm check`      | Lint and format check |
| `pnpm lint:fix`   | Fix lint problems     |

## Docker

```bash
docker build -t nestjs-template .
docker run -p 8080:8080 nestjs-template
```

## After you create a repo from this template

1. Change `name`, `repository`, `bugs` and `author` in `package.json`.
2. Update the copyright line in `LICENSE`.
3. Add your settings to `.env.example`.
4. Run `/audit` in your AI tool, or edit `AGENTS.md` by hand, so it describes your project.

## License

[MIT](LICENSE)

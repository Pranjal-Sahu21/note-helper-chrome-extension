# PageGist Express REST Backend Service

Node.js REST API service built with TypeScript, Express, Zod, Helmet, Pino, and Prisma ORM.

## Architecture

Follows a strict layered pattern:
`Route -> Controller -> Validator -> Service -> Database / External API`

## Commands

- `npm run dev`: Start backend development server with ts-node-dev.
- `npm run build`: Compile TypeScript into `dist/`.
- `npm start`: Launch compiled server from `dist/server.js`.
- `npm run test`: Run Vitest test suite.

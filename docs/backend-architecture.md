# Backend Architecture — PageGist

## Layered Design Pattern

The Express backend strictly enforces a single-direction data flow pipeline:

```text
HTTP Request
     │
     ▼
Route Declaration (e.g. annotation.routes.ts)
     │
     ▼
Middleware (Request Logger, Security Helmet, Auth)
     │
     ▼
Validator (Zod Schema Validation)
     │
     ▼
Controller (Express req/res handling & HTTP codes)
     │
     ▼
Service Layer (Business logic & calculations)
     │
     ▼
Database / External API (Prisma ORM / OpenAI / TTS)
```

---

## Architectural Rules

1. **No Business Logic in Routes**: Express routes only map paths and attach middlewares/controllers.
2. **No Express Invasions in Services**: Services take raw data objects and return domain entities or throw domain errors. They do not accept `req` or `res` objects.
3. **Structured Logging**: All requests and errors pass through `pino` structured logger middleware.
4. **Centralized Error Handling**: Uncaught errors are caught by `error.middleware.ts` returning normalized JSON error responses.

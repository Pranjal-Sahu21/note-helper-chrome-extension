# Database Schema & Models — PageGist

## Entities & Relationships

The database architecture uses Prisma ORM targeting PostgreSQL.

```text
+----------------+        1:N        +------------------+
|    Website     |<------------------|    Annotation    |
+----------------+                   +------------------+
        |
        | 1:N
        +----------------------------+
        |                            |
        v 1:N                        v 1:N
+----------------+                   +------------------+
|      Note      |                   |     Summary      |
+----------------+                   +--------+---------+
                                              |
                                              | 1:1
                                              v
                                     +------------------+
                                     |   AudioSummary   |
                                     +------------------+
```

---

## Prisma Indexes & Optimization

Key indexes are declared in `backend/prisma/schema.prisma` to optimize query response times:

- `Website.url` (Unique lookup index)
- `Website.domain` (Domain filtering index)
- `Annotation.websiteId` (Foreign key lookup)
- `Annotation.createdAt` (Timeline sorting index)
- `Note.websiteId` (Foreign key lookup)
- `Summary.websiteId` (Foreign key lookup)

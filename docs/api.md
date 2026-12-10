# API Specification — PageGist Backend

Base URL: `http://localhost:5000/api`

---

## Implemented / Health Endpoints

### `GET /api/health`

Checks server health status.

#### Response `200 OK`

```json
{
  "status": "ok",
  "timestamp": "2026-09-06T17:00:00.000Z",
  "uptime": 12.34
}
```

---

## Prepared API Endpoint Specifications

### Annotations

#### `GET /api/annotations`

Retrieve all annotations (optionally filtered by `url`).

#### `POST /api/annotations`

Create a new annotation.

#### `GET /api/annotations/:id`

Retrieve annotation by ID.

#### `PATCH /api/annotations/:id`

Update an existing annotation note or color.

#### `DELETE /api/annotations/:id`

Delete an annotation by ID.

---

### Summaries & Audio

#### `POST /api/summaries`

_(Future Phase)_ Stubbed endpoint for requesting LLM webpage summaries.

#### `GET /api/summaries/:id`

_(Future Phase)_ Retrieve summary by ID.

#### `POST /api/audio`

_(Future Phase)_ Stubbed endpoint for generating text-to-speech audio script summaries.

#### `GET /api/audio/:id`

_(Future Phase)_ Retrieve generated audio summary metadata.

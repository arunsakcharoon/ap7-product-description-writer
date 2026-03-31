# Architecture

## Request Flow

### Single Product
```
Browser → POST /api/generate-single → validateInput → checkRateLimit → generateProductContent → JSON response
```

### CSV Batch
```
Browser → parse CSV client-side → POST /api/generate-batch → validate all rows → SSE stream
  ↳ asyncPool(3 concurrent) → generateProductContent per row → progress events → complete event
```

## Component Hierarchy
```
layout.tsx (server, SEO meta, Toaster)
  └── page.tsx (client)
        ├── ToneSelector
        ├── Tabs (single / csv)
        ├── SingleProductForm | CsvUpload
        │     └── CsvUpload: file parsing, preview table, progress bar
        └── ResultsDisplay
              ├── SingleResult (cards with copy buttons)
              └── BatchResults (table with expandable rows, CSV download)
```

## API Route Design
All routes return `{ success: boolean, data?: T, error?: string }`.

The batch endpoint uses Server-Sent Events (SSE) to stream progress. Each event is a JSON `BatchProgress` object. The final event has `type: "complete"` with all results.

## Rate Limiting
In-memory sliding-window per client IP. Resets on Vercel cold start — acceptable for a stateless app. Limits:
- Single: 10 requests/min/IP
- Batch: 2 requests/min/IP

## CSV Processing
- Client-side: PapaParse parses the file, validates headers and row count, shows preview
- Server-side: validates each row, processes with bounded concurrency (3), streams progress via SSE
- Per-row errors are captured without aborting the batch

## Error Handling
| Layer | Strategy |
|---|---|
| Client input | Form validation + toast messages |
| CSV parsing | Per-row error collection, skip invalid rows |
| API validation | 400 with specific error message |
| Rate limiting | 429 with Retry-After header |
| Claude API | Catch, return 500 with user-friendly message |
| AI response parsing | Validate JSON shape, fallback error per row |
| React rendering | ErrorBoundary with retry button |

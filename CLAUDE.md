# AI Product Description Writer

## Project Overview
A stateless SaaS app that generates SEO-optimized product descriptions using Claude AI. Users enter products via a single-product form or CSV upload and receive: SEO titles, 150-word descriptions, 5 feature bullets, and 10 SEO keywords.

## Tech Stack
- **Framework**: Next.js 15 (App Router, TypeScript)
- **Styling**: Tailwind CSS + shadcn/ui
- **AI**: Claude API via `@anthropic-ai/sdk`
- **CSV**: PapaParse
- **Deployment**: Vercel

## Project Structure
```
src/
  app/                    # Next.js App Router
    api/
      generate-single/    # POST - single product generation
      generate-batch/     # POST - CSV batch with SSE streaming
      health/             # GET - health check
    layout.tsx            # Root layout with SEO meta
    page.tsx              # Main page (client component)
  components/             # React components
    ui/                   # shadcn/ui primitives
    ToneSelector.tsx
    SingleProductForm.tsx
    CsvUpload.tsx
    ResultsDisplay.tsx
    ErrorBoundary.tsx
  config/
    constants.ts          # Limits, tone list, CSV columns
    prompts.ts            # AI system prompt builder
  lib/
    claude-client.ts      # Anthropic SDK wrapper
    csv-parser.ts         # Parse/generate CSV
    rate-limiter.ts       # In-memory rate limiting
    validators.ts         # Input validation
    utils.ts              # Helpers (cn, asyncPool, getClientIp)
  types/
    index.ts              # Shared TypeScript interfaces
```

## Key Documentation
- **system_prompt.md** — AI agent system prompt (source of truth for AI behavior)
- **PRODUCT_FEATURES.md** — User-facing feature list (non-technical)
- **product.md** — Original product specification

## Conventions
- File naming: kebab-case
- Component naming: PascalCase
- Import alias: `@/*` maps to `src/*`
- API responses: `{ success: boolean, data?: T, error?: string }`
- All inputs validated and sanitized before reaching Claude API

## Environment Variables
- `ANTHROPIC_API_KEY` — Required. Server-side only.

## Development
```bash
npm install
cp .env.example .env.local   # Add your API key
npm run dev                   # http://localhost:3000
npm run build                 # Production build
```

## Testing
```bash
npm test                      # Run all tests
```

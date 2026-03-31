# AI Product Description Writer

Generate SEO-optimized product titles, descriptions, feature bullets, and keywords — powered by Claude AI.

## Features
- **Single Product Mode** — Enter one product and get instant results
- **Bulk CSV Upload** — Upload a CSV of products and generate descriptions for all at once
- **4 Tones** — Professional, Casual, Luxury, Budget-Friendly
- **CSV Download** — Export all generated content as a ready-to-use CSV
- **Real-time Progress** — SSE streaming shows batch generation progress live
- **No Account Required** — Stateless, no login, no data stored

## Tech Stack
- Next.js 15 (App Router, TypeScript)
- Tailwind CSS + shadcn/ui
- Claude API (`@anthropic-ai/sdk`)
- PapaParse (CSV parsing)
- Vercel (deployment)

## Getting Started

### Prerequisites
- Node.js 18+
- An Anthropic API key

### Setup
```bash
git clone <repo-url>
cd ap7-product-description-writer
npm install
cp .env.example .env.local
```

Edit `.env.local` and add your API key:
```
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxx
```

### Development
```bash
npm run dev
```
Open http://localhost:3000

### Production Build
```bash
npm run build
npm start
```

## CSV Format
Your CSV file must include these columns:

| Column | Required | Description |
|---|---|---|
| name | Yes | Product name |
| category | Yes | Product category |
| features | Yes | Key features (comma-separated or free text) |
| target_customer | No | Target audience |

Example:
```csv
name,category,features,target_customer
Wireless Headphones,Electronics,"Noise cancellation, 30hr battery, Bluetooth 5.3",Commuters
Yoga Mat,Fitness,"Non-slip, 6mm thick, eco-friendly material",Yoga practitioners
```

## API Endpoints

### POST /api/generate-single
Generate content for a single product.

**Body:**
```json
{
  "product": { "name": "...", "category": "...", "features": "...", "targetCustomer": "..." },
  "tone": "professional"
}
```

### POST /api/generate-batch
Generate content for multiple products via SSE streaming.

**Body:**
```json
{
  "products": [{ "name": "...", "category": "...", "features": "..." }],
  "tone": "casual"
}
```

### GET /api/health
Health check endpoint.

## Deploy to Vercel

1. Push to GitHub
2. Import the repo in Vercel
3. Add `ANTHROPIC_API_KEY` to Environment Variables
4. Deploy

The batch endpoint uses `maxDuration: 60` which requires Vercel Pro for CSVs with many rows.

## Limits
- CSV max size: 2 MB
- CSV max rows: 100
- Field max length: 500 characters
- Rate limits: 10 single requests/min, 2 batch requests/min per IP

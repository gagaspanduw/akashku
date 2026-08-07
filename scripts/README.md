# Content Generation Scripts

This directory contains scripts for generating articles via AI.

## Quick Start

1. **Copy env file and add API key:**
   ```bash
   cp .env.example .env
   # edit .env and add your ANTHROPIC_API_KEY or OPENAI_API_KEY
   ```

2. **Generate a single article from a topic:**
   ```bash
   npm run generate -- "Topik spesifik yang kamu mau"
   ```

3. **Generate a batch of 5 articles:**
   ```bash
   npm run generate:batch
   ```

4. **Generate for a specific category:**
   ```bash
   node scripts/generate-content.mjs --category web3
   ```

5. **Use a topic queue** (advanced):
   ```bash
   cp scripts/topic-queue.example.json scripts/topic-queue.json
   # edit topic-queue.json with your topics
   node scripts/generate-content.mjs --topic-queue
   ```

## Daily Automation (Scheduled Publish)

```bash
npm run schedule                      # 1 article × 3 categories = 3 articles/day
node scripts/scheduled-publish.mjs --per-category 2 --commit   # auto git push
```

Schedule this with:
- **GitHub Actions** — see `.github/workflows/publish.yml`
- **Cloudflare Cron Triggers** — point at a Worker that calls this
- **Local cron** — `0 8 * * * cd /path/to/site && npm run schedule --commit`

## Topic Queue Format

Edit `scripts/topic-queue.json`:
```json
[
  { "topic": "Pintu menurunkan fee trading", "category": "web3" },
  { "topic": "AI generatif untuk UMKM", "category": "ai" }
]
```

The queue is consumed FIFO. Topics already used today (by slug) are skipped to avoid duplicates.

## Output Location

Generated files go to `src/content/news/YYYY-MM-DD-slug.md` with proper frontmatter for Astro's content collections.

## Important Notes

⚠️ **Always review AI-generated content before publishing.** The script is a starting point, not a finished product. Check:
- Facts and numbers (AI can hallucinate)
- Source citations (add real URLs in `source:` field)
- Tone and accuracy
- Indonesian grammar and naturalness

The `draft: true` flag in frontmatter hides articles from production builds — flip to `false` to publish.

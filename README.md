# Akashku — Tech & Web3 News Indonesia

Situs berita harian Bahasa Indonesia untuk tech, AI, dan web3. Konten disimpan sebagai markdown, di-generate via AI, di-host gratis di Cloudflare Pages.

> "Akash" (Sanskrit: langit) + "ku" (milikku) = langitku. Kami melihat industri teknologi dari atas, lalu merangkumnya untuk kamu.

## Stack

- **[Astro 5](https://astro.build)** — static site generator
- **Cloudflare Pages** — hosting & CDN (gratis)
- **TypeScript** strict
- **Vanilla CSS** — design system dengan CSS variables, dark mode
- **MDX** — extended markdown untuk artikel
- **AI content generation** — Claude (Anthropic) atau OpenAI via Node script
- **RSS + Sitemap** — built-in
- **AdSense-ready** — slots scaffolded, tinggal isi publisher ID

## Struktur

```
akashku-site/
├── src/
│   ├── content/news/        # ← artikel markdown masuk sini
│   ├── content.config.ts    # schema untuk frontmatter
│   ├── consts.ts            # site config (nama, kategori, social)
│   ├── components/          # Header, Footer, PostCard, AdSlot, Newsletter
│   ├── layouts/             # BaseLayout, PostLayout
│   ├── pages/               # routes (news, categories, tags, rss, robots, sitemap)
│   └── styles/global.css    # design system
├── scripts/
│   ├── generate-content.mjs # ← AI generator (Claude/OpenAI)
│   ├── scheduled-publish.mjs # daily batch generator
│   └── topic-queue.example.json
├── public/                  # favicon, ads.txt
├── astro.config.mjs
├── package.json
└── .env.example
```

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Add API key

```bash
cp .env.example .env
```

Edit `.env` dan isi salah satu:
- `ANTHROPIC_API_KEY=sk-ant-...` (recommended, lebih murah)
- `OPENAI_API_KEY=sk-...` (alternatif)

### 3. Generate articles

```bash
# Generate 1 artikel dari topik tertentu
npm run generate -- "Pintu menurunkan fee trading Bitcoin"

# Generate 5 artikel (random topics)
npm run generate:batch

# Generate untuk kategori spesifik
node scripts/generate-content.mjs --category web3
```

Lihat `scripts/README.md` untuk opsi lengkap.

### 4. Develop locally

```bash
npm run dev
```

Buka `http://localhost:4321` — sample articles sudah ada, jadi kamu langsung bisa lihat tampilannya.

### 5. Build static site

```bash
npm run build
```

Output di `dist/`. Pure static files, tinggal deploy.

## Deploy ke Cloudflare Pages

Ada dua cara — pilih yang paling cocok:

### Cara A: Git integration (recommended)

1. Push repo ini ke GitHub
2. Buka [Cloudflare Dashboard](https://dash.cloudflare.com) → **Pages** → **Create a project** → **Connect to Git**
3. Pilih repo `akashku-site`
4. Build settings:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Environment variables:** (optional, untuk AI) tambahkan `ANTHROPIC_API_KEY` di sini juga
5. Klik **Save and Deploy**
6. Setelah deploy berhasil, ke tab **Custom domains** → **Set up a custom domain** → masukkan `akashku.my.id`
7. Ikuti instruksi untuk update nameserver atau tambahkan CNAME record di registrar domain kamu
8. SSL otomatis di-provision

Setelah setup ini, setiap push ke `main` akan auto-deploy. 🎉

### Cara B: Direct upload (tanpa Git)

```bash
npm install -g wrangler
npm run build
wrangler pages deploy dist --project-name=akashku
```

Untuk custom domain, setup manual di dashboard.

## Domain Setup untuk `akashku.my.id`

Karena `.my.id` adalah domain Indonesia, kamu manage nameserver di registrar tempat kamu daftar domain (biasanya sudah include Cloudflare nameservers kalau kamu pakai Cloudflare Registrar).

**Kalau nameserver sudah di Cloudflare:**
1. Pages → project → Custom domains → tambahkan `akashku.my.id`
2. Selesai. SSL otomatis.

**Kalau nameserver masih di registrar lain:**
1. Pages → project → Custom domains → tambahkan `akashku.my.id`
2. Cloudflare akan kasih CNAME target (misal `akashku-site.pages.dev`)
3. Di registrar domain, tambahkan CNAME record: `akashku.my.id` → `akashku-site.pages.dev`
4. Atau lebih mudah: pindah nameserver ke Cloudflare (gratis), lalu setup jadi straightforward

## Content Workflow

### Manual: tulis/edit sendiri

1. Buat file baru di `src/content/news/YYYY-MM-DD-slug.md`
2. Frontmatter:
   ```yaml
   ---
   title: "Judul artikel"
   description: "Deskripsi untuk SEO dan kartu"
   pubDate: 2026-08-06
   category: tech       # tech | web3 | ai
   tags: ["tag1", "tag2"]
   image: ""            # opsional
   featured: false
   draft: false         # set true untuk hide dari production
   ---
   ```
3. Tulis markdown di bawahnya
4. `git add . && git commit -m "content: judul" && git push` → auto deploy

### AI-assisted: generate otomatis

```bash
# Single article
npm run generate -- "Topik kamu"

# Batch
npm run generate:batch

# Daily automation (recommended)
npm run schedule
```

Untuk daily automation penuh dengan auto-commit, lihat `.github/workflows/publish.yml` — jalan setiap jam 8 pagi WIB.

## Monetization

### AdSense (siap pakai, tinggal aktivasi)

1. Daftar [Google AdSense](https://adsense.google.com) dengan domain `akashku.my.id`
2. Setelah disetujui, dapatin publisher ID (format: `ca-pub-1234567890123456`)
3. Tambahkan ke `.env`:
   ```
   PUBLIC_ADSENSE_ID=ca-pub-1234567890123456
   ```
4. Update `public/ads.txt`:
   ```
   google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0
   ```
5. Redeploy

Slot iklan sudah di-place di: hero, mid-article, end-article, footer. Tinggal customize sesuai kebutuhan.

### Affiliate links

Edit `src/components/Newsletter.astro` atau buat komponen `AffiliateLink.astro` untuk crypto exchanges, hosting, SaaS tools. Tambahkan link di akhir artikel yang relevan.

### Newsletter sponsorship

Newsletter signup sudah pakai [Buttondown](https://buttondown.email) embed. Sign up gratis, ganti username di `src/components/Newsletter.astro`. Setelah punya 1k+ subscribers, kamu bisa jual sponsored slots.

## Customization

### Ganti nama/branding

Edit `src/consts.ts`:
```ts
export const SITE = {
  name: 'Akashku',
  title: '...',
  description: '...',
  // ...
};
```

### Tambah kategori baru

1. Edit `src/consts.ts` → tambah ke `CATEGORIES`
2. Edit `src/content.config.ts` → tambah ke enum `category`

### Ganti warna

CSS variables di `src/styles/global.css` bagian `:root`. Cari `--color-accent` (sky blue) dan `--color-accent-2` (indigo). Ganti ke brand color kamu.

## SEO Checklist

- ✅ Per-page meta tags (title, description, OG, Twitter card)
- ✅ Canonical URLs
- ✅ Sitemap (`/sitemap-index.xml`)
- ✅ RSS feed (`/rss.xml`)
- ✅ Robots.txt
- ✅ Structured data (article schema) — built into PostLayout
- ✅ Mobile-friendly, fast loading (Astro = zero JS by default)
- ⚠️ Untuk AdSense approval: butuh 3-6 bulan konten konsisten dulu

## Performance

Astro generates **zero JavaScript by default** untuk static pages. Cuma JS kecil untuk theme toggle dan mobile nav. Score Lighthouse biasanya 95+ di semua kategori.

## Scripts

| Command | Deskripsi |
|---|---|
| `npm run dev` | Dev server dengan HMR |
| `npm run build` | Build production ke `dist/` |
| `npm run preview` | Preview production build |
| `npm run generate` | Generate 1 artikel via AI |
| `npm run generate:batch` | Generate 5 artikel random |
| `npm run schedule` | Daily publish (3 artikel, 1 per kategori) |

## Roadmap (ide)

- [ ] Cover image generation (lewat AI image gen tool, simpan di R2/Cloudinary)
- [ ] Search functionality (Pagefind)
- [ ] Related articles berdasarkan tags
- [ ] View counter per artikel
- [ ] Newsletter archive
- [ ] Multi-author support
- [ ] Translation (English version)

## Lisensi

MIT — fork dan pakai sesukamu.

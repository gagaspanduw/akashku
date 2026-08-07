# Deploying Akashku to Cloudflare

You need a Cloudflare account (free tier works) and a one-time auth setup. Then deploy is one command.

## Option A: Direct deploy via API token (recommended, fully scripted)

Best for: getting live in 5 minutes, no GitHub needed.

### 1. Create a Cloudflare API token

1. Go to <https://dash.cloudflare.com/profile/api-tokens>
2. Click **Create Token** → use the **Edit Cloudflare Pages** template (or custom with these permissions):
   - Account → Cloudflare Pages → Edit
3. Copy the token (you'll only see it once)

### 2. Set the token

```bash
export CLOUDFLARE_API_TOKEN=your-token-here
```

For permanent use, add to `~/.zshrc` or `~/.bashrc`:
```bash
echo 'export CLOUDFLARE_API_TOKEN=your-token-here' >> ~/.zshrc
source ~/.zshrc
```

You also need your Account ID. Get it from:
```bash
npx wrangler whoami
# or look at the Cloudflare dashboard right sidebar
```

Set it:
```bash
export CLOUDFLARE_ACCOUNT_ID=your-account-id-here
```

### 3. Deploy

```bash
cd akashku-site
npm run deploy
```

This builds the site and pushes it to Cloudflare Pages. First deploy creates the project automatically.

### 4. Add custom domain

After the first deploy:

```bash
# Easiest: go to Cloudflare dashboard
# Pages → akashku → Custom domains → Set up a custom domain → akashku.my.id
#
# Or via CLI:
npx wrangler pages domain add akashku.my.id --project-name=akashku
```

If your domain isn't on Cloudflare yet, the dashboard will give you a CNAME to add at your registrar. Or, easiest path: move the domain to Cloudflare (free) and it just works.

---

## Option B: Interactive login (`wrangler login`)

If you don't want to deal with API tokens:

```bash
cd akashku-site
npm run cf:login
```

This opens a browser to authenticate. After that, all `wrangler` commands work.

```bash
npm run deploy
```

---

## Option C: Git + Cloudflare Pages integration (best long-term, auto-deploy)

Best for: every time you push to GitHub, the site auto-deploys. No manual deploys ever.

### 1. Push to GitHub

```bash
cd akashku-site
git add .
git commit -m "initial deploy"
gh repo create akashku --public --source=. --remote=origin --push
```

Or use the GitHub web UI to create the repo, then:
```bash
git remote add origin git@github.com:yourusername/akashku.git
git push -u origin main
```

### 2. Connect in Cloudflare Pages

1. Go to <https://dash.cloudflare.com> → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**
2. Select your `akashku` repo
3. Build settings:
   - **Framework preset:** Astro
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Root directory:** (leave empty)
4. (Optional) Add environment variables for AI generation:
   - `ANTHROPIC_API_KEY` = your key
5. Click **Save and Deploy**

### 3. Add custom domain

In Cloudflare Pages → akashku → **Custom domains** → **Set up a custom domain** → enter `akashku.my.id`

### 4. Done

Now every time you `git push`, the site auto-deploys. The GitHub Action for daily AI content publishing is already configured (`.github/workflows/publish.yml`).

---

## After deploy: next steps

1. **Visit your site** at the `*.pages.dev` URL given by Cloudflare
2. **Verify** the custom domain works
3. **Set up AdSense** (optional, for revenue):
   - Get approved at <https://adsense.google.com> with `akashku.my.id`
   - Add `PUBLIC_ADSENSE_ID` env var in Cloudflare Pages settings
   - Update `public/ads.txt`
4. **Generate your first real articles** with `npm run generate -- "topik"`
5. **Commit and push** to trigger redeploy

## Troubleshooting

### "Authentication error [code: 10000]"

Your API token is wrong or expired. Re-create it.

### "Project not found"

First deploy creates the project. If you see this, just run `npm run deploy` again.

### "Build failed" but build works locally

Check Cloudflare Pages build log. Usually it's a Node version mismatch — set `NODE_VERSION=20` in env vars.

### Custom domain not resolving

- If using Cloudflare nameservers: just works
- If using other registrar: add the CNAME they gave you, wait 5-30 min for DNS propagation
- For `.my.id` specifically, you may need to contact your registrar to allow CNAME at apex — or move nameservers to Cloudflare (recommended)

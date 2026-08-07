#!/usr/bin/env node
/**
 * scheduled-publish.mjs — generate articles on a cron schedule
 *
 * Designed to be called by GitHub Actions / Cloudflare Cron Triggers / cron
 * on a daily basis. It generates one article per category per day by default.
 *
 * Usage:
 *   node scripts/scheduled-publish.mjs                    # 1 article per category
 *   node scripts/scheduled-publish.mjs --per-category 2  # 2 per category
 *   node scripts/scheduled-publish.mjs --commit           # auto-commit & push
 *
 * Env:
 *   ANTHROPIC_API_KEY / OPENAI_API_KEY
 *   GIT_REMOTE   — git remote name (default: origin)
 *   GIT_BRANCH   — branch to push to (default: current branch)
 */

import { execSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function parseArgs() {
  const args = process.argv.slice(2);
  const opts = {
    perCategory: 1,
    commit: false,
  };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--per-category') opts.perCategory = parseInt(args[++i], 10) || 1;
    else if (args[i] === '--commit') opts.commit = true;
  }
  return opts;
}

function run(cmd, opts = {}) {
  return execSync(cmd, { cwd: ROOT, stdio: 'inherit', ...opts }).toString();
}

async function main() {
  const opts = parseArgs();
  const categories = ['tech', 'web3', 'ai'];

  console.log('⏰ Akashku scheduled publish');
  console.log(`   ${opts.perCategory} article(s) per category, ${categories.length} categories`);

  const { spawn } = await import('node:child_process');
  let totalGenerated = 0;

  for (const cat of categories) {
    for (let i = 0; i < opts.perCategory; i++) {
      console.log(`\n[${cat} ${i + 1}/${opts.perCategory}]`);
      try {
        const child = spawn('node', ['scripts/generate-content.mjs', '--category', cat], {
          cwd: ROOT,
          stdio: 'inherit',
        });
        await new Promise((resolve, reject) => {
          child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`exit ${code}`))));
        });
        totalGenerated++;
      } catch (err) {
        console.error(`  ❌ ${cat}: ${err.message}`);
      }
      // Pause
      await new Promise((r) => setTimeout(r, 3000));
    }
  }

  console.log(`\n✨ ${totalGenerated} articles generated.`);

  if (opts.commit && totalGenerated > 0) {
    try {
      run('git add src/content/');
      const message = `content: scheduled publish ${new Date().toISOString().split('T')[0]}`;
      run(`git commit -m "${message}"`);
      const remote = process.env.GIT_REMOTE || 'origin';
      const branch =
        process.env.GIT_BRANCH || run('git rev-parse --abbrev-ref HEAD').trim();
      run(`git push ${remote} ${branch}`);
      console.log('✅ Pushed to git');
    } catch (err) {
      console.error(`❌ Git ops failed: ${err.message}`);
    }
  } else {
    console.log('\n📋 Review articles, then:');
    console.log('   git add src/content/ && git commit -m "content: new" && git push');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

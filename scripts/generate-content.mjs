#!/usr/bin/env node
/**
 * generate-content.mjs — AI content generator for Akashku
 *
 * Generates news articles in Bahasa Indonesia as markdown files with proper
 * frontmatter. Output goes to src/content/news/ and follows the schema in
 * src/content.config.ts.
 *
 * Usage:
 *   node scripts/generate-content.mjs "Topik spesifik di sini"
 *   node scripts/generate-content.mjs --batch 5
 *   node scripts/generate-content.mjs --category web3
 *   node scripts/generate-content.mjs --topic-queue
 *
 * Env:
 *   ANTHROPIC_API_KEY  — Anthropic API key (preferred)
 *   OPENAI_API_KEY     — fallback if no Anthropic
 *   MODEL              — model override, default claude-sonnet-4-20250514
 *   OPENAI_MODEL       — OpenAI model, default gpt-4o
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const NEWS_DIR = path.join(ROOT, 'src', 'content', 'news');
const TOPICS_FILE = path.join(__dirname, 'topic-queue.json');

// ============================================
// Helpers
// ============================================

function parseArgs() {
  const args = process.argv.slice(2);
  const opts = {
    topic: null,
    batch: 1,
    category: null,
    useQueue: false,
    dryRun: false,
  };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--batch') opts.batch = parseInt(args[++i], 10) || 1;
    else if (arg === '--category') opts.category = args[++i];
    else if (arg === '--topic-queue') opts.useQueue = true;
    else if (arg === '--dry-run') opts.dryRun = true;
    else if (!arg.startsWith('--')) opts.topic = arg;
  }
  return opts;
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
}

function todayIso() {
  return new Date().toISOString().split('T')[0];
}

function timestampSlug() {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}${String(d.getSeconds()).padStart(2, '0')}`;
}

async function loadTopicQueue() {
  try {
    const data = await fs.readFile(TOPICS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

async function pickNextTopic(opts) {
  if (opts.topic) return { topic: opts.topic, category: opts.category };

  // Pull from queue
  const queue = await loadTopicQueue();
  if (queue.length > 0) {
    const next = queue.shift();
    await fs.writeFile(TOPICS_FILE, JSON.stringify(queue, null, 2));
    return { topic: next.topic, category: next.category ?? opts.category };
  }

  // Fall back to category-specific idea
  const cat = opts.category ?? 'tech';
  const ideas = {
    tech: [
      'Pergerakan startup AI Indonesia di Q3 2026',
      'Peluncuran smartphone terbaru dari vendor lokal',
      'Kebijakan baru Kementerian Kominfo soal platform digital',
    ],
    web3: [
      'Update terbaru dari Pintu/Indodax/Pluang untuk investor ritel',
      'Pergerakan harga Bitcoin dan kripto utama minggu ini',
      'Regulasi OJK terbaru soal crypto exchange di Indonesia',
    ],
    ai: [
      'Adopsi AI di startup dan UMKM Indonesia',
      'Pelatihan model AI berbahasa Indonesia',
      'Perbandingan tool AI untuk content creator lokal',
    ],
  };
  const pool = ideas[cat] ?? ideas.tech;
  const topic = pool[Math.floor(Math.random() * pool.length)];
  return { topic, category: cat };
}

// ============================================
// AI Providers
// ============================================

const SYSTEM_PROMPT = `Kamu adalah penulis berita teknologi untuk situs Indonesia bernama Akashku. Tugasmu: menulis artikel pendek (400-700 kata) dalam Bahasa Indonesia dengan nada informatif, netral, dan tidak clickbait.

ATURAN PENTING:
- Hanya tulis konten yang faktual dan terverifikasi. JANGAN mengarang angka, nama, kutipan, atau peristiwa yang tidak nyata.
- Jika topik terlalu spesifik dan kamu tidak yakin dengan faktanya, tulis artikel yang lebih generik tentang tren/arah, BUKAN seolah-olah meliput peristiwa spesifik.
- Akhiri dengan catatan "Catatan: Konten ini dibuat dengan bantuan AI dan dapat mengandung kesalahan. Selalu verifikasi informasi penting dari sumber resmi."
- Gunakan markdown standar: heading (##, ###), bold, italic, list, dan paragraf.
- Jangan gunakan HTML.
- Frontmatter HARUS menggunakan format YAML yang valid.
- Slug URL akan digenerate otomatis dari judul, jadi jangan masukkan slug di frontmatter.
- image: biarkan kosong string "" — akan diisi kemudian oleh script jika ada.
- source: kosongkan string "" kecuali artikel mengutip rilis pers tertentu.

KATEGORI YANG TERSEDIA: tech, web3, ai. Pilih SATU yang paling sesuai.

OUTPUT FORMAT (langsung artikel, tanpa penjelasan tambahan):
---
title: "..."
description: "..."
pubDate: 2026-08-06T00:00:00.000Z
category: "tech"
tags: ["tag1", "tag2", "tag3"]
image: ""
imageAlt: ""
author: "Tim Akashku"
source: ""
featured: false
draft: false
---

# Judul tidak perlu diulang di body

Paragraf pembuka...

## Sub-judul

Konten...

dst.`;

async function generateWithAnthropic(topic, category) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY not set');
  const model = process.env.MODEL || 'claude-sonnet-4-20250514';

  const userMsg = category
    ? `Tulis artikel berita dalam Bahasa Indonesia untuk kategori "${category}" dengan topik: ${topic}`
    : `Tulis artikel berita dalam Bahasa Indonesia dengan topik: ${topic}. Pilih kategori yang paling sesuai (tech, web3, atau ai).`;

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 3000,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMsg }],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Anthropic API ${res.status}: ${err}`);
  }
  const data = await res.json();
  return data.content[0].text;
}

async function generateWithOpenAI(topic, category) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY not set');
  const model = process.env.OPENAI_MODEL || 'gpt-4o';

  const userMsg = category
    ? `Tulis artikel berita dalam Bahasa Indonesia untuk kategori "${category}" dengan topik: ${topic}`
    : `Tulis artikel berita dalam Bahasa Indonesia dengan topik: ${topic}. Pilih kategori yang paling sesuai (tech, web3, atau ai).`;

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: 3000,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userMsg },
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenAI API ${res.status}: ${err}`);
  }
  const data = await res.json();
  return data.choices[0].message.content;
}

async function generateArticle(topic, category) {
  if (process.env.ANTHROPIC_API_KEY) {
    return generateWithAnthropic(topic, category);
  }
  if (process.env.OPENAI_API_KEY) {
    return generateWithOpenAI(topic, category);
  }
  throw new Error('No API key found. Set ANTHROPIC_API_KEY or OPENAI_API_KEY in .env');
}

// ============================================
// Frontmatter validation / normalization
// ============================================

function extractFrontmatter(markdown) {
  const match = markdown.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) {
    throw new Error('Generated content is missing frontmatter');
  }
  const [, frontmatter, body] = match;

  // Parse simple YAML frontmatter
  const fm = {};
  for (const line of frontmatter.split('\n')) {
    const m = line.match(/^(\w+):\s*(.*)$/);
    if (!m) continue;
    let [, key, value] = m;
    value = value.trim();
    // Remove quotes
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
    // Parse arrays
    if (value.startsWith('[') && value.endsWith(']')) {
      try {
        value = JSON.parse(value);
      } catch {
        value = value
          .slice(1, -1)
          .split(',')
          .map((s) => s.trim().replace(/^["']|["']$/g, ''))
          .filter(Boolean);
      }
    }
    if (value === 'true') value = true;
    if (value === 'false') value = false;
    fm[key] = value;
  }

  return { fm, body: body.trim() };
}

function buildFrontmatter(fm) {
  const lines = ['---'];
  for (const [key, value] of Object.entries(fm)) {
    if (Array.isArray(value)) {
      const arr = value.map((v) => `"${v}"`).join(', ');
      lines.push(`${key}: [${arr}]`);
    } else if (typeof value === 'string') {
      // Escape quotes
      const escaped = value.replace(/"/g, '\\"');
      lines.push(`${key}: "${escaped}"`);
    } else {
      lines.push(`${key}: ${value}`);
    }
  }
  lines.push('---');
  return lines.join('\n');
}

// ============================================
// Main
// ============================================

async function generateOne(opts) {
  const { topic, category } = await pickNextTopic(opts);
  console.log(`\n📝 Generating: ${topic}${category ? ` [${category}]` : ''}`);

  const raw = await generateArticle(topic, category);
  const { fm, body } = extractFrontmatter(raw);

  // Normalize
  const today = new Date();
  const slug = slugify(fm.title || topic);
  const filename = `${todayIso()}-${slug}.md`;
  const filepath = path.join(NEWS_DIR, filename);

  // Check for duplicate (same slug today)
  try {
    const existing = await fs.readdir(NEWS_DIR);
    if (existing.some((f) => f.includes(slug))) {
      console.log(`⏭️  Skipping: ${slug} already exists today`);
      return null;
    }
  } catch {
    // directory may not exist yet
  }

  const normalized = {
    title: fm.title || topic,
    description: fm.description || topic,
    pubDate: today.toISOString(),
    category: ['tech', 'web3', 'ai'].includes(fm.category) ? fm.category : category || 'tech',
    tags: Array.isArray(fm.tags) ? fm.tags : [],
    image: '',
    imageAlt: '',
    author: 'Tim Akashku',
    source: '',
    featured: false,
    draft: false,
  };

  const output = `${buildFrontmatter(normalized)}\n\n${body}\n`;

  if (opts.dryRun) {
    console.log('--- DRY RUN OUTPUT ---');
    console.log(output);
    console.log('--- END ---');
    return null;
  }

  await fs.mkdir(NEWS_DIR, { recursive: true });
  await fs.writeFile(filepath, output, 'utf-8');
  console.log(`✅ Wrote: ${path.relative(ROOT, filepath)}`);
  return filepath;
}

async function main() {
  const opts = parseArgs();

  console.log('🚀 Akashku content generator');
  console.log(`   Provider: ${process.env.ANTHROPIC_API_KEY ? 'Anthropic' : process.env.OPENAI_API_KEY ? 'OpenAI' : 'NONE — set API key!'}`);
  console.log(`   Batch: ${opts.batch}`);

  if (!process.env.ANTHROPIC_API_KEY && !process.env.OPENAI_API_KEY) {
    console.error('\n❌ No API key. Set ANTHROPIC_API_KEY or OPENAI_API_KEY in .env');
    console.error('   cp .env.example .env && edit .env');
    process.exit(1);
  }

  let success = 0;
  for (let i = 0; i < opts.batch; i++) {
    try {
      const result = await generateOne(opts);
      if (result) success++;
    } catch (err) {
      console.error(`❌ Failed: ${err.message}`);
    }
    // Pause between requests to be polite
    if (i < opts.batch - 1) {
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  console.log(`\n✨ Done. ${success}/${opts.batch} articles generated.`);
  if (success > 0 && !opts.dryRun) {
    console.log('   Next: git add . && git commit -m "content: new articles" && git push');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

#!/usr/bin/env node
/**
 * Send a Jekyll post to confirmed eek.ro newsletter subscribers.
 *
 * Usage:
 *   node scripts/send-post.mjs --stats
 *   node scripts/send-post.mjs ../_posts/2026-12-07-1-5b-part-1.markdown --dry-run
 *   node scripts/send-post.mjs ../_posts/2026-12-07-1-5b-part-1.markdown --test hello@eek.ro
 *   node scripts/send-post.mjs ../_posts/2026-12-07-1-5b-part-1.markdown --send
 *
 * Reads NEWSLETTER_ADMIN_TOKEN (and optional API_BASE=https://eek.ro) from environment or newsletter/.env.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, '../.env');

if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = val;
  }
}

const API_BASE = (process.env.API_BASE || 'https://eek.ro').replace(/\/$/, '');
const TOKEN = process.env.NEWSLETTER_ADMIN_TOKEN || '';

const args = process.argv.slice(2);
const hasFlag = (f) => args.includes(f);
const flagVal = (f) => {
  const i = args.indexOf(f);
  return i >= 0 ? args[i + 1] : null;
};

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m) throw new Error('Missing YAML frontmatter');
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([a-zA-Z0-9_-]+):\s*(.+)$/);
    if (kv) meta[kv[1]] = kv[2].trim().replace(/^["']|["']$/g, '');
  }
  return { meta, body: m[2].trim() };
}

function stripMd(text) {
  return text
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')
    .replace(/[*_`>#]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function buildPostEdition(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const { meta, body } = parseFrontmatter(raw);
  const title = meta.title;
  const slug = meta.slug || path.basename(filePath).replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/\.(md|markdown)$/, '');
  if (!title) throw new Error('Post is missing title in frontmatter');

  const postUrl = `https://eek.ro/${slug}/`;
  const subtitle = meta.subtitle || meta.description || '';
  const paragraphs = body
    .split(/\r?\n\r?\n+/)
    .map((p) => p.trim())
    .filter((p) => p && p !== '---' && !p.startsWith('{%'));
  const opener = paragraphs.slice(0, 2);

  const serif = "Georgia, 'Times New Roman', Times, serif";
  const mono = "Menlo, Monaco, Consolas, 'Courier New', monospace";
  const openerHtml = opener
    .map(
      (p) =>
        `<p style="margin:0 0 16px;font-family:${serif};font-size:17px;line-height:28px;color:#333845">${esc(stripMd(p))}</p>`,
    )
    .join('\n');

  const subject = `New on eek.ro: ${title}`;
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#faf8f5">
<div style="display:none;max-height:0;overflow:hidden">${esc(subtitle || stripMd(opener[0] || ''))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#faf8f5">
<tr><td align="center" style="padding:28px 12px 44px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px">
<tr><td style="background:#272935;border-radius:8px 8px 0 0;padding:22px 32px">
  <div style="font-family:${mono};font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:#ff9e92;margin:0 0 4px">New Post</div>
  <div style="font-family:${mono};font-size:17px;font-weight:600;color:#faf8f5;margin:0">eek.ro</div>
</td></tr>
<tr><td style="background:#ffffff;border:1px solid #e4dfd7;border-top:0;border-radius:0 0 8px 8px;padding:30px 32px">
  <h1 style="margin:0 0 10px;font-family:${serif};font-size:28px;font-weight:600;line-height:34px;color:#1e212a">${esc(title)}</h1>
  ${subtitle ? `<p style="margin:0 0 22px;font-family:${serif};font-style:italic;font-size:16px;line-height:24px;color:#575b66">${esc(subtitle)}</p>` : ''}
  ${openerHtml}
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 6px">
  <tr><td style="border-radius:4px;background:#b83224">
    <a href="${esc(postUrl)}" style="display:inline-block;padding:13px 22px;font-family:${mono};font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:4px">Read the full post &raquo;</a>
  </td></tr></table>
</td></tr>
<tr><td style="padding:20px 32px 0">
  <p style="margin:0;font-family:${mono};font-size:12px;line-height:20px;color:#575b66">
    You're receiving this because you subscribed at <a href="https://eek.ro" style="color:#b83224">eek.ro</a>.
    Reply to <a href="mailto:hello@eek.ro" style="color:#b83224">hello@eek.ro</a> or
    <a href="{{unsubscribe_url}}" style="color:#b83224">unsubscribe in one click</a>.
  </p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    title,
    subtitle ? `${subtitle}\n` : '',
    opener.map(stripMd).join('\n\n'),
    `\nRead the full post: ${postUrl}`,
    '\n--',
    'Radu-Sebastian Amarie (https://eek.ro) · hello@eek.ro',
    'Unsubscribe: {{unsubscribe_url}}',
  ].join('\n');

  return { slug, subject, html, text };
}

async function api(endpoint, opts = {}) {
  if (!TOKEN) throw new Error('Missing NEWSLETTER_ADMIN_TOKEN (set in newsletter/.env or env)');
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...opts,
    headers: {
      authorization: `Bearer ${TOKEN}`,
      'content-type': 'application/json',
      ...(opts.headers || {}),
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${JSON.stringify(data)}`);
  return data;
}

async function main() {
  if (hasFlag('--stats')) {
    const stats = await api('/api/stats', { method: 'GET' });
    console.log(JSON.stringify(stats, null, 2));
    return;
  }

  const postFile = args.find((a) => !a.startsWith('--'));
  if (!postFile) {
    console.error('Usage: node scripts/send-post.mjs <post.markdown> [--dry-run | --test email | --send]');
    process.exit(1);
  }

  const edition = buildPostEdition(path.resolve(postFile));

  if (hasFlag('--dry-run')) {
    console.log('Slug:', edition.slug);
    console.log('Subject:', edition.subject);
    console.log('--- TEXT PREVIEW ---\n' + edition.text);
    return;
  }

  const testTo = flagVal('--test');
  if (testTo) {
    const res = await api('/api/send', {
      method: 'POST',
      body: JSON.stringify({ ...edition, testTo }),
    });
    console.log('Test email sent:', res);
    return;
  }

  if (!hasFlag('--send')) {
    console.error('Pass --dry-run, --test <email>, or --send');
    process.exit(1);
  }

  let totalSent = 0;
  let totalFailed = 0;
  while (true) {
    const res = await api('/api/send', {
      method: 'POST',
      body: JSON.stringify(edition),
    });
    totalSent += res.sent || 0;
    totalFailed += res.failed || 0;
    console.log('Batch:', res);
    if (!res.remaining || res.stopped) break;
  }
  console.log(`Done. Total sent: ${totalSent}, failed: ${totalFailed}`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});

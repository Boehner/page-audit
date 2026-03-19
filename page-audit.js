#!/usr/bin/env node
/**
 * page-audit — Ad Landing Page Readiness Checker
 *
 * Audits any URL for ad readiness: OG tags, CTAs, word count,
 * tech stack, and load time. Prints a scored report to stdout.
 *
 * Usage:  SNAPAPI_KEY=your_key node page-audit.js https://your-page.com
 * Free key (100 checks/month): https://snapapi.tech
 *
 * Requires Node.js 18+ — zero npm dependencies.
 */

'use strict';

const https = require('node:https');
const { URL } = require('node:url');

// ── Config ─────────────────────────────────────────────────────────────────

const API_KEY  = process.env.SNAPAPI_KEY || '';
const BASE     = 'https://api.snapapi.tech';

// ── Helpers ────────────────────────────────────────────────────────────────

function usage() {
  console.log('\nUsage: SNAPAPI_KEY=your_key node page-audit.js <url>\n');
  console.log('  Example: SNAPAPI_KEY=snap_abc123 node page-audit.js https://example.com/lp\n');
  console.log('  Get a free key at https://snapapi.tech (100 checks/month, no credit card)\n');
  process.exit(1);
}

function get(urlStr) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(urlStr);
    const opts = {
      hostname: parsed.hostname,
      path: parsed.pathname + (parsed.search || ''),
      method: 'GET',
      headers: { 'x-api-key': API_KEY },
    };
    const req = https.request(opts, (res) => {
      let body = '';
      res.on('data', c => { body += c; });
      res.on('end', () => {
        try { resolve(JSON.parse(body)); }
        catch { reject(new Error(`Non-JSON response (HTTP ${res.statusCode}): ${body.slice(0, 120)}`)); }
      });
    });
    req.on('error', reject);
    req.setTimeout(45_000, () => req.destroy(new Error('Request timed out')));
    req.end();
  });
}

function field(val) {
  return val && String(val).trim() ? String(val).trim() : null;
}

// ── Main ───────────────────────────────────────────────────────────────────

async function main() {
  const rawUrl = process.argv[2];
  if (!rawUrl) usage();

  if (!API_KEY) {
    console.error('\n[ERROR] SNAPAPI_KEY environment variable is not set.');
    console.error('        Get a free key at https://snapapi.tech\n');
    process.exit(1);
  }

  // Normalise URL
  let pageUrl;
  try {
    pageUrl = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`).href;
  } catch {
    console.error(`\n[ERROR] Invalid URL: ${rawUrl}\n`);
    process.exit(1);
  }

  const enc = encodeURIComponent(pageUrl);
  console.log(`\nAuditing: ${pageUrl}\n`);

  // Parallel API calls
  let analyze = null, metadata = null;

  const [analyzeResult, metadataResult] = await Promise.allSettled([
    get(`${BASE}/v1/analyze?url=${enc}&api_key=${encodeURIComponent(API_KEY)}`),
    get(`${BASE}/v1/metadata?url=${enc}&api_key=${encodeURIComponent(API_KEY)}`),
  ]);

  if (analyzeResult.status === 'fulfilled') {
    analyze = analyzeResult.value;
  } else {
    console.error(`[ERROR] Analyze call failed: ${analyzeResult.reason.message}`);
  }

  if (metadataResult.status === 'fulfilled') {
    metadata = metadataResult.value;
  } else {
    console.error(`[ERROR] Metadata call failed: ${metadataResult.reason.message}`);
  }

  if (!analyze && !metadata) {
    console.error('\nCould not retrieve any data for this URL.\n');
    process.exit(1);
  }

  // Extract fields
  const ogTitle       = field(metadata?.og_title)      || field(metadata?.title);
  const ogDescription = field(metadata?.og_description) || field(metadata?.description);
  const ogImage       = field(metadata?.og_image);
  const twitterCard   = field(metadata?.twitter_card);
  const ctas          = Array.isArray(analyze?.cta)
    ? analyze.cta
    : (analyze?.primary_cta ? [analyze.primary_cta] : []);
  const wordCount     = analyze?.word_count  ?? null;
  const techStack     = Array.isArray(analyze?.technologies) ? analyze.technologies : [];
  const loadTime      = analyze?.load_time_ms ?? null;

  // Score (out of 5)
  const s1 = ogTitle       ? 1 : 0;  // OG title present
  const s2 = ogImage       ? 1 : 0;  // OG image present
  const s3 = ctas.length   ? 1 : 0;  // At least 1 CTA
  const s4 = (wordCount != null && wordCount > 300) ? 1 : 0;  // Word count > 300
  const s5 = (loadTime  != null && loadTime  < 3000) ? 1 : 0;  // Load time < 3s
  const score = s1 + s2 + s3 + s4 + s5;

  const recommendation =
    score <= 2 ? 'Needs significant work before running ads.' :
    score <= 4 ? 'Good — address the missing items above before launching.' :
                 'Ad-ready. ✓';

  // Print report
  const hr = '─'.repeat(48);
  console.log(hr);
  console.log('  PAGE AUDIT REPORT');
  console.log(hr);
  console.log(`  URL:         ${pageUrl}`);
  console.log(`  OG Title:    ${ogTitle       || '✗ MISSING'}`);
  console.log(`  OG Desc:     ${ogDescription ? (ogDescription.length > 70 ? ogDescription.slice(0, 67) + '…' : ogDescription) : '✗ MISSING'}`);
  console.log(`  OG Image:    ${ogImage       || '✗ MISSING'}`);
  console.log(`  Twitter Card:${twitterCard   ? ' ' + twitterCard : ' (not set)'}`);
  console.log(`  CTAs found:  ${ctas.length ? `${ctas.length} — ${ctas.slice(0, 3).join(', ')}` : '✗ none detected'}`);
  console.log(`  Word Count:  ${wordCount != null ? wordCount + (wordCount > 300 ? ' ✓' : ' ✗ (< 300)') : 'unknown'}`);
  console.log(`  Tech Stack:  ${techStack.length ? techStack.join(', ') : 'not detected'}`);
  console.log(`  Load Time:   ${loadTime  != null ? loadTime + 'ms' + (loadTime < 3000 ? ' ✓' : ' ✗ (> 3s)') : 'unknown'}`);
  console.log(hr);
  console.log(`  Score: ${score}/5`);
  console.log(`  → ${recommendation}`);
  console.log(hr + '\n');
}

main().catch(err => {
  console.error(`\n[FATAL] ${err.message}\n`);
  process.exit(1);
});

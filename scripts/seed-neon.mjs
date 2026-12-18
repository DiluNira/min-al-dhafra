#!/usr/bin/env node
/**
 * Min Al Dhafra — Neon Serverless Postgres Setup & Bulk Data Loader
 *
 * Usage:
 *   DATABASE_URL="postgres://..." npm run db:setup
 *   DATABASE_URL="postgres://..." npm run db:setup -- --file data.json
 *   DATABASE_URL="postgres://..." npm run db:setup -- --file data.json --source real
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { neon } from '@neondatabase/serverless';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const args = { file: null, source: null, skipSeed: false };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--file' && argv[i + 1]) {
      args.file = argv[++i];
    } else if (token.startsWith('--file=')) {
      args.file = token.slice('--file='.length);
    } else if (token === '--source' && argv[i + 1]) {
      args.source = argv[++i];
    } else if (token.startsWith('--source=')) {
      args.source = token.slice('--source='.length);
    } else if (token === '--skip-seed') {
      args.skipSeed = true;
    }
  }
  return args;
}

/**
 * Splits a SQL file into individual statements while respecting single-quoted strings
 * and `--` line comments.
 */
function splitSqlStatements(sqlText) {
  const statements = [];
  let current = '';
  let inSingleQuote = false;
  let inLineComment = false;

  for (let i = 0; i < sqlText.length; i++) {
    const ch = sqlText[i];
    const next = sqlText[i + 1];

    if (inLineComment) {
      if (ch === '\n') {
        inLineComment = false;
        current += '\n';
      }
      continue;
    }

    if (!inSingleQuote && ch === '-' && next === '-') {
      inLineComment = true;
      i++;
      continue;
    }

    if (ch === "'") {
      current += ch;
      if (inSingleQuote && next === "'") {
        current += next;
        i++;
      } else {
        inSingleQuote = !inSingleQuote;
      }
      continue;
    }

    if (!inSingleQuote && ch === ';') {
      const trimmed = current.trim();
      if (trimmed.length > 0) {
        statements.push(trimmed);
      }
      current = '';
      continue;
    }

    current += ch;
  }

  const tail = current.trim();
  if (tail.length > 0) {
    statements.push(tail);
  }
  return statements;
}

function calculateSplit(totalAed) {
  const total = Math.round(Number(totalAed) || 0);
  const familyShareAed = Math.round(total * 0.8);
  const runnerShareAed = Math.round(total * 0.1);
  const platformShareAed = total - familyShareAed - runnerShareAed;
  return { total, familyShareAed, runnerShareAed, platformShareAed };
}

async function hashPassword(secret) {
  const enc = new TextEncoder();
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(String(secret)),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 },
    key,
    256
  );
  const toHex = (arr) =>
    Array.from(arr)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  return `pbkdf2_sha256$100000$${toHex(salt)}$${toHex(new Uint8Array(bits))}`;
}

async function runSqlFile(sql, filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const statements = splitSqlStatements(content);
  for (const stmt of statements) {
    await sql.query(stmt);
  }
  return statements.length;
}

async function loadJsonFile(sql, filePath, defaultSource) {
  const resolved = path.resolve(process.cwd(), filePath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Bulk data file not found: ${resolved}`);
  }
  const data = JSON.parse(fs.readFileSync(resolved, 'utf8'));
  const sourceFallback =
    defaultSource === 'real' || defaultSource === 'test' || defaultSource === 'simulated'
      ? defaultSource
      : 'real';

  const counts = { vendors: 0, users: 0, orders: 0, wallet_passes: 0, whatsapp_events: 0 };

  if (Array.isArray(data.vendors)) {
    for (const v of data.vendors) {
      const ds = v.data_source || sourceFallback;
      await sql`
        INSERT INTO vendors (id, name, arabic_name, category, location, whatsapp_number, jar_sku, pass_prefix, data_source)
        VALUES (
          ${v.id},
          ${v.name},
          ${v.arabic_name || ''},
          ${v.category || 'Heritage Goods'},
          ${v.location || 'Al Dhafra'},
          ${v.whatsapp_number || process.env.ADMIN_WHATSAPP_NUMBER || '+971500000000'},
          ${v.jar_sku || ''},
          ${v.pass_prefix || ''},
          ${ds}
        )
        ON CONFLICT (id) DO NOTHING
      `;
      counts.vendors++;
    }
  }

  if (Array.isArray(data.users)) {
    for (const u of data.users) {
      const passwordHash =
        u.password_hash || (await hashPassword(u.pin || u.password || '4040'));
      await sql`
        INSERT INTO users (id, name, phone, email, password_hash, role, vendor_id)
        VALUES (
          ${u.id || `usr_${Date.now()}_${counts.users}`},
          ${u.name || 'Al Dhafra User'},
          ${u.phone || null},
          ${u.email || null},
          ${passwordHash},
          ${u.role || 'vendor'},
          ${u.vendor_id || null}
        )
        ON CONFLICT (id) DO NOTHING
      `;
      counts.users++;
    }
  }

  if (Array.isArray(data.orders)) {
    for (const o of data.orders) {
      const split = calculateSplit(o.total_aed ?? o.totalAed ?? 150);
      const ds = o.data_source || sourceFallback;
      await sql`
        INSERT INTO orders (
          id, vendor_id, customer_name, customer_phone, customer_city, item_name,
          total_aed, family_share_aed, runner_share_aed, platform_share_aed,
          status, runner_name, data_source
        )
        VALUES (
          ${o.id || `ORD-${Date.now()}-${counts.orders}`},
          ${o.vendor_id || o.vendorId || 'umm-saeed'},
          ${o.customer_name || o.customerName || 'Festival Guest'},
          ${o.customer_phone || o.customerPhone || ''},
          ${o.customer_city || o.customerCity || 'Abu Dhabi'},
          ${o.item_name || o.itemName || 'Royal Liwa Dukhoon'},
          ${split.total},
          ${o.family_share_aed ?? split.familyShareAed},
          ${o.runner_share_aed ?? split.runnerShareAed},
          ${o.platform_share_aed ?? split.platformShareAed},
          ${o.status || 'new'},
          ${o.runner_name || o.runnerName || 'Khaled Al Mazrouei'},
          ${ds}
        )
        ON CONFLICT (id) DO NOTHING
      `;
      counts.orders++;
    }
  }

  if (Array.isArray(data.wallet_passes)) {
    for (const p of data.wallet_passes) {
      const ds = p.data_source || sourceFallback;
      await sql`
        INSERT INTO wallet_passes (id, vendor_id, pass_code, holder_phone, reorder_count, data_source)
        VALUES (
          ${p.id || `PASS-${Date.now()}-${counts.wallet_passes}`},
          ${p.vendor_id || p.vendorId || 'umm-saeed'},
          ${p.pass_code || p.passCode},
          ${p.holder_phone || p.holderPhone || ''},
          ${Number(p.reorder_count ?? p.reorderCount ?? 0)},
          ${ds}
        )
        ON CONFLICT (id) DO NOTHING
      `;
      counts.wallet_passes++;
    }
  }

  if (Array.isArray(data.whatsapp_events)) {
    for (const ev of data.whatsapp_events) {
      const ds = ev.data_source || sourceFallback;
      await sql`
        INSERT INTO whatsapp_events (id, vendor_id, event_type, from_phone, text_body, payload_json, data_source)
        VALUES (
          ${ev.id || `evt_${Date.now()}_${counts.whatsapp_events}`},
          ${ev.vendor_id || ev.vendorId || null},
          ${ev.event_type || ev.eventType || 'OTHER'},
          ${ev.from_phone || ev.from || 'unknown'},
          ${ev.text_body || ev.rawText || ''},
          ${JSON.stringify(ev.payload_json || ev)},
          ${ds}
        )
        ON CONFLICT (id) DO NOTHING
      `;
      counts.whatsapp_events++;
    }
  }

  return counts;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (!databaseUrl) {
    console.error('Error: DATABASE_URL environment variable is required.');
    console.error('Usage: DATABASE_URL="postgres://..." npm run db:setup [-- --file data.json]');
    process.exit(1);
  }

  const sql = neon(databaseUrl);

  console.log('1/2 Applying db/schema.sql...');
  const schemaCount = await runSqlFile(sql, path.join(REPO_ROOT, 'db', 'schema.sql'));
  console.log(`    Applied ${schemaCount} schema statements.`);

  if (!args.skipSeed) {
    console.log('2/2 Applying db/seed.sql (idempotent)...');
    const seedCount = await runSqlFile(sql, path.join(REPO_ROOT, 'db', 'seed.sql'));
    console.log(`    Applied ${seedCount} seed statements.`);
  }

  if (args.file) {
    console.log(`Bulk loading records from ${args.file}...`);
    const counts = await loadJsonFile(sql, args.file, args.source);
    console.log('    Loaded:', JSON.stringify(counts));
  }

  console.log('Neon database setup complete.');
}

main().catch((err) => {
  console.error('Neon database setup failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});

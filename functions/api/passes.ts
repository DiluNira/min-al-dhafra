import {
  getDb,
  getDemoPasses,
  getDemoVendors,
  jsonResponse,
  methodNotAllowed,
  normalizePhone,
  optionsResponse,
  parseJsonBody,
  sanitizeDataSource,
  sanitizeIdentifier,
  type DemoPassRow,
  type PagesContext,
} from '../_lib/db';
import {
  DEFAULT_DISCOUNT_TEXT,
  type WalletPassRecord,
} from '../_lib/pkpass';

interface CreatePassPayload {
  id?: string;
  vendorId?: string;
  vendor_id?: string;
  passCode?: string;
  pass_code?: string;
  holderPhone?: string;
  holder_phone?: string;
  reorderCount?: number;
  reorder_count?: number;
  dataSource?: string;
  data_source?: string;
}

interface PatchPassPayload {
  id?: string;
  passCode?: string;
  pass_code?: string;
  action?: string;
}

function enrichDemoPass(row: DemoPassRow): WalletPassRecord {
  const vendors = getDemoVendors();
  const vendor =
    vendors.find((v) => v.id === row.vendor_id) ?? vendors[0];
  return {
    ...row,
    vendor_name: vendor?.name ?? "Umm Saeed's Liwa Kitchen",
    vendor_arabic_name: vendor?.arabic_name ?? 'مطبخ أم سعيد في ليوا',
    location: vendor?.location ?? "Mezaira'a",
    jar_sku: vendor?.jar_sku ?? 'LIF-B14-DUK',
    whatsapp_number: vendor?.whatsapp_number ?? '+971569366806',
    discount_text: DEFAULT_DISCOUNT_TEXT,
  };
}

export async function onRequestOptions(): Promise<Response> {
  return optionsResponse('GET, POST, PATCH, OPTIONS');
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  try {
    const url = new URL(context.request.url);
    const idParam = url.searchParams.get('id')?.trim() || '';
    const vendorId = url.searchParams.get('vendorId')?.trim() || '';
    const sql = getDb(context.env);

    if (sql) {
      let rows: Array<Record<string, unknown>>;
      if (idParam) {
        rows = (await sql`
          SELECT
            wp.id, wp.vendor_id, wp.pass_code, wp.holder_phone, wp.reorder_count, wp.data_source, wp.created_at,
            v.name AS vendor_name, v.arabic_name AS vendor_arabic_name, v.location, v.jar_sku, v.whatsapp_number
          FROM wallet_passes wp
          LEFT JOIN vendors v ON v.id = wp.vendor_id
          WHERE wp.id = ${idParam} OR wp.pass_code = ${idParam}
          LIMIT 1
        `) as Array<Record<string, unknown>>;
      } else if (vendorId) {
        rows = (await sql`
          SELECT
            wp.id, wp.vendor_id, wp.pass_code, wp.holder_phone, wp.reorder_count, wp.data_source, wp.created_at,
            v.name AS vendor_name, v.arabic_name AS vendor_arabic_name, v.location, v.jar_sku, v.whatsapp_number
          FROM wallet_passes wp
          LEFT JOIN vendors v ON v.id = wp.vendor_id
          WHERE wp.vendor_id = ${vendorId}
          ORDER BY wp.created_at DESC
          LIMIT 100
        `) as Array<Record<string, unknown>>;
      } else {
        rows = (await sql`
          SELECT
            wp.id, wp.vendor_id, wp.pass_code, wp.holder_phone, wp.reorder_count, wp.data_source, wp.created_at,
            v.name AS vendor_name, v.arabic_name AS vendor_arabic_name, v.location, v.jar_sku, v.whatsapp_number
          FROM wallet_passes wp
          LEFT JOIN vendors v ON v.id = wp.vendor_id
          ORDER BY wp.created_at DESC
          LIMIT 100
        `) as Array<Record<string, unknown>>;
      }

      const passes = rows.map((r) => ({
        ...r,
        reorder_count: Number(r.reorder_count ?? 0),
        vendor_name: String(r.vendor_name || "Umm Saeed's Liwa Kitchen"),
        vendor_arabic_name: String(r.vendor_arabic_name || 'من الظفرة'),
        location: String(r.location || 'Al Dhafra'),
        jar_sku: String(r.jar_sku || 'LIF-B14-DUK'),
        whatsapp_number: String(r.whatsapp_number || '+971569366806'),
        discount_text: DEFAULT_DISCOUNT_TEXT,
      }));

      return jsonResponse({
        ok: true,
        database: 'neon_live',
        pass: passes[0] ?? null,
        passes,
      });
    }

    const demoPasses = getDemoPasses();
    let filtered = demoPasses;
    if (idParam) {
      filtered = demoPasses.filter(
        (p) => p.id === idParam || p.pass_code === idParam
      );
    } else if (vendorId) {
      filtered = demoPasses.filter((p) => p.vendor_id === vendorId);
    }

    const enriched = filtered.map(enrichDemoPass);
    return jsonResponse({
      ok: true,
      database: 'demo_fallback',
      pass: enriched[0] ?? null,
      passes: enriched,
    });
  } catch {
    return jsonResponse({ error: 'Failed to load wallet passes' }, 500);
  }
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const raw = await context.request.text();
    const parsed = parseJsonBody<CreatePassPayload>(raw);
    if (!parsed.ok) {
      return jsonResponse({ error: parsed.error }, 400);
    }

    const body = parsed.data;
    const vendorId = sanitizeIdentifier(
      body.vendorId ?? body.vendor_id,
      'umm-saeed',
      48
    );
    const passCode = sanitizeIdentifier(
      body.passCode ?? body.pass_code,
      `MAD-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      40
    );
    const id = sanitizeIdentifier(
      body.id,
      `PASS-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      48
    );
    const holderPhone = normalizePhone(body.holderPhone ?? body.holder_phone);
    const rawReorders = Number(body.reorderCount ?? body.reorder_count ?? 0);
    const reorderCount =
      Number.isFinite(rawReorders) && rawReorders >= 0
        ? Math.floor(rawReorders)
        : 0;
    const dataSource = sanitizeDataSource(
      body.dataSource ?? body.data_source,
      'real'
    );

    const sql = getDb(context.env);
    if (sql) {
      const inserted = await sql`
        INSERT INTO wallet_passes (id, vendor_id, pass_code, holder_phone, reorder_count, data_source)
        VALUES (${id}, ${vendorId}, ${passCode}, ${holderPhone}, ${reorderCount}, ${dataSource})
        ON CONFLICT (pass_code) DO UPDATE SET
          reorder_count = wallet_passes.reorder_count + 1,
          holder_phone = COALESCE(NULLIF(EXCLUDED.holder_phone, ''), wallet_passes.holder_phone)
        RETURNING id, vendor_id, pass_code, holder_phone, reorder_count, data_source, created_at
      `;

      return jsonResponse(
        {
          ok: true,
          database: 'neon_live',
          pass: {
            ...inserted[0],
            discount_text: DEFAULT_DISCOUNT_TEXT,
          },
        },
        201
      );
    }

    const demoPasses = getDemoPasses();
    const existing = demoPasses.find(
      (p) => p.pass_code === passCode || p.id === id
    );
    if (existing) {
      existing.reorder_count += 1;
      if (holderPhone) existing.holder_phone = holderPhone;
      return jsonResponse(
        {
          ok: true,
          database: 'demo_fallback',
          pass: enrichDemoPass(existing),
        },
        201
      );
    }

    const record: DemoPassRow = {
      id,
      vendor_id: vendorId,
      pass_code: passCode,
      holder_phone: holderPhone,
      reorder_count: reorderCount,
      data_source: dataSource,
      created_at: new Date().toISOString(),
    };
    demoPasses.unshift(record);

    return jsonResponse(
      {
        ok: true,
        database: 'demo_fallback',
        pass: enrichDemoPass(record),
      },
      201
    );
  } catch {
    return jsonResponse({ error: 'Failed to issue wallet pass' }, 500);
  }
}

export async function onRequestPatch(context: PagesContext): Promise<Response> {
  try {
    const raw = await context.request.text();
    const parsed = parseJsonBody<PatchPassPayload>(raw);
    if (!parsed.ok) {
      return jsonResponse({ error: parsed.error }, 400);
    }

    const body = parsed.data;
    const lookup = sanitizeIdentifier(
      body.id ?? body.passCode ?? body.pass_code,
      '',
      48
    );
    if (!lookup) {
      return jsonResponse(
        { error: 'Pass id or passCode is required.' },
        400
      );
    }

    const sql = getDb(context.env);
    if (sql) {
      const updated = (await sql`
        UPDATE wallet_passes
        SET reorder_count = reorder_count + 1
        WHERE id = ${lookup} OR pass_code = ${lookup}
        RETURNING id, vendor_id, pass_code, holder_phone, reorder_count, data_source, created_at
      `) as Array<Record<string, unknown>>;

      if (updated.length === 0) {
        return jsonResponse({ error: 'Wallet pass not found.' }, 404);
      }

      const passRow = updated[0];
      const vendorRows = (await sql`
        SELECT name, arabic_name, location, jar_sku, whatsapp_number
        FROM vendors
        WHERE id = ${String(passRow.vendor_id)}
        LIMIT 1
      `) as Array<Record<string, unknown>>;
      const v = vendorRows[0] ?? {};

      return jsonResponse({
        ok: true,
        database: 'neon_live',
        pass: {
          ...passRow,
          reorder_count: Number(passRow.reorder_count ?? 0),
          vendor_name: String(v.name || "Umm Saeed's Liwa Kitchen"),
          vendor_arabic_name: String(v.arabic_name || 'من الظفرة'),
          location: String(v.location || 'Al Dhafra'),
          jar_sku: String(v.jar_sku || 'LIF-B14-DUK'),
          whatsapp_number: String(v.whatsapp_number || '+971569366806'),
          discount_text: DEFAULT_DISCOUNT_TEXT,
        },
      });
    }

    const demoPasses = getDemoPasses();
    const target = demoPasses.find(
      (p) => p.id === lookup || p.pass_code === lookup
    );
    if (!target) {
      return jsonResponse({ error: 'Wallet pass not found.' }, 404);
    }

    target.reorder_count += 1;
    return jsonResponse({
      ok: true,
      database: 'demo_fallback',
      pass: enrichDemoPass(target),
    });
  } catch {
    return jsonResponse({ error: 'Failed to redeem wallet pass' }, 500);
  }
}

export async function onRequest(): Promise<Response> {
  return methodNotAllowed('GET, POST, PATCH, OPTIONS');
}

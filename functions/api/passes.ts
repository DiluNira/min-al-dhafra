import {
  getDb,
  getDemoPasses,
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

export async function onRequestOptions(): Promise<Response> {
  return optionsResponse('GET, POST, OPTIONS');
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  try {
    const url = new URL(context.request.url);
    const vendorId = url.searchParams.get('vendorId')?.trim() || '';
    const sql = getDb(context.env);

    if (sql) {
      const rows = vendorId
        ? await sql`
            SELECT id, vendor_id, pass_code, holder_phone, reorder_count, data_source, created_at
            FROM wallet_passes
            WHERE vendor_id = ${vendorId}
            ORDER BY created_at DESC
            LIMIT 100
          `
        : await sql`
            SELECT id, vendor_id, pass_code, holder_phone, reorder_count, data_source, created_at
            FROM wallet_passes
            ORDER BY created_at DESC
            LIMIT 100
          `;

      return jsonResponse({
        ok: true,
        database: 'neon_live',
        passes: rows,
      });
    }

    const demoPasses = getDemoPasses();
    const filtered = vendorId
      ? demoPasses.filter((p) => p.vendor_id === vendorId)
      : demoPasses;

    return jsonResponse({
      ok: true,
      database: 'demo_fallback',
      passes: filtered,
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
          pass: inserted[0],
        },
        201
      );
    }

    const demoPasses = getDemoPasses();
    const existing = demoPasses.find((p) => p.pass_code === passCode);
    if (existing) {
      existing.reorder_count += 1;
      if (holderPhone) existing.holder_phone = holderPhone;
      return jsonResponse(
        {
          ok: true,
          database: 'demo_fallback',
          pass: existing,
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
        pass: record,
      },
      201
    );
  } catch {
    return jsonResponse({ error: 'Failed to issue wallet pass' }, 500);
  }
}

export async function onRequest(): Promise<Response> {
  return methodNotAllowed('GET, POST, OPTIONS');
}

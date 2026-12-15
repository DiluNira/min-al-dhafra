import {
  CORS_HEADERS,
  getDb,
  getDemoPasses,
  getDemoVendors,
  jsonResponse,
  methodNotAllowed,
  optionsResponse,
  sanitizeIdentifier,
  type PagesContext,
} from '../../_lib/db';
import {
  buildPassUrl,
  DEFAULT_DISCOUNT_TEXT,
  generatePkpassArchive,
  type WalletPassRecord,
} from '../../_lib/pkpass';

async function loadPassRecord(
  idParam: string,
  context: PagesContext
): Promise<{
  database: 'neon_live' | 'demo_fallback';
  pass: WalletPassRecord;
} | null> {
  const sql = getDb(context.env);

  if (sql) {
    let rows: Array<Record<string, unknown>> = [];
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
    }
    if (rows.length === 0) {
      rows = (await sql`
        SELECT
          wp.id, wp.vendor_id, wp.pass_code, wp.holder_phone, wp.reorder_count, wp.data_source, wp.created_at,
          v.name AS vendor_name, v.arabic_name AS vendor_arabic_name, v.location, v.jar_sku, v.whatsapp_number
        FROM wallet_passes wp
        LEFT JOIN vendors v ON v.id = wp.vendor_id
        ORDER BY wp.created_at ASC
        LIMIT 1
      `) as Array<Record<string, unknown>>;
    }

    if (rows.length > 0) {
      const r = rows[0];
      return {
        database: 'neon_live',
        pass: {
          id: String(r.id),
          vendor_id: String(r.vendor_id),
          pass_code: String(r.pass_code),
          holder_phone: String(r.holder_phone ?? ''),
          reorder_count: Number(r.reorder_count ?? 0),
          data_source: String(r.data_source ?? 'simulated'),
          created_at: String(r.created_at ?? new Date().toISOString()),
          vendor_name: String(r.vendor_name || "Umm Saeed's Liwa Kitchen"),
          vendor_arabic_name: String(r.vendor_arabic_name || 'مطبخ أم سعيد في ليوا'),
          location: String(r.location || "Mezaira'a"),
          jar_sku: String(r.jar_sku || 'LIF-B14-DUK'),
          whatsapp_number: String(r.whatsapp_number || '+971569366806'),
          discount_text: DEFAULT_DISCOUNT_TEXT,
        },
      };
    }
  }

  const demoPasses = getDemoPasses();
  const demoVendors = getDemoVendors();
  const matched =
    (idParam
      ? demoPasses.find((p) => p.id === idParam || p.pass_code === idParam)
      : undefined) ?? demoPasses[0];

  if (!matched) return null;
  const vendor =
    demoVendors.find((v) => v.id === matched.vendor_id) ?? demoVendors[0];

  return {
    database: 'demo_fallback',
    pass: {
      ...matched,
      vendor_name: vendor?.name ?? "Umm Saeed's Liwa Kitchen",
      vendor_arabic_name: vendor?.arabic_name ?? 'مطبخ أم سعيد في ليوا',
      location: vendor?.location ?? "Mezaira'a",
      jar_sku: vendor?.jar_sku ?? 'LIF-B14-DUK',
      whatsapp_number: vendor?.whatsapp_number ?? '+971569366806',
      discount_text: DEFAULT_DISCOUNT_TEXT,
    },
  };
}

export async function onRequestOptions(): Promise<Response> {
  return optionsResponse('GET, OPTIONS');
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  try {
    const url = new URL(context.request.url);
    const idParam = sanitizeIdentifier(url.searchParams.get('id'), '', 48);
    const format = url.searchParams.get('format')?.trim().toLowerCase() || '';

    const loaded = await loadPassRecord(idParam, context);
    if (!loaded) {
      return jsonResponse({ error: 'Wallet pass not found.' }, 404);
    }

    const { archive, passJson, manifest, signing } =
      await generatePkpassArchive(loaded.pass, context.env);

    const serialNumber = loaded.pass.pass_code || loaded.pass.id;

    if (format === 'json') {
      return jsonResponse({
        ok: true,
        database: loaded.database,
        signed: signing.signed,
        signingConfigured: signing.signed,
        missingEnvVars: signing.missingEnvVars,
        pass: {
          ...loaded.pass,
          serialNumber,
          passUrl: buildPassUrl(serialNumber),
        },
        manifest,
        passJson,
        archiveSizeBytes: archive.byteLength,
      });
    }

    const bodyBuf = new ArrayBuffer(archive.byteLength);
    new Uint8Array(bodyBuf).set(archive);

    return new Response(bodyBuf, {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        'Content-Type': 'application/vnd.apple.pkpass',
        'Content-Disposition': `attachment; filename="${serialNumber}.pkpass"`,
        'X-Pass-Signed': signing.signed ? 'true' : 'false',
        'X-Pass-Serial': serialNumber,
      },
    });
  } catch {
    return jsonResponse({ error: 'Failed to generate Apple Wallet pass' }, 500);
  }
}

export async function onRequest(): Promise<Response> {
  return methodNotAllowed('GET, OPTIONS');
}

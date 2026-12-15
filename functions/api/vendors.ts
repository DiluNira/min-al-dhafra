import {
  getDb,
  getDemoVendors,
  jsonResponse,
  methodNotAllowed,
  normalizePhone,
  optionsResponse,
  parseJsonBody,
  sanitizeDataSource,
  sanitizeIdentifier,
  sanitizeText,
  type DemoVendorRow,
  type PagesContext,
} from '../_lib/db';

interface CreateVendorPayload {
  id?: string;
  name?: string;
  arabicName?: string;
  arabic_name?: string;
  category?: string;
  location?: string;
  whatsappNumber?: string;
  whatsapp_number?: string;
  jarSku?: string;
  jar_sku?: string;
  passPrefix?: string;
  pass_prefix?: string;
  dataSource?: string;
  data_source?: string;
}

export async function onRequestOptions(): Promise<Response> {
  return optionsResponse('GET, POST, OPTIONS');
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  try {
    const sql = getDb(context.env);
    const url = new URL(context.request.url);
    const dataSource = url.searchParams.get('dataSource');

    if (sql) {
      const rows =
        dataSource === 'real' ||
        dataSource === 'test' ||
        dataSource === 'simulated'
          ? await sql`
              SELECT id, name, arabic_name, category, location, whatsapp_number, jar_sku, pass_prefix, data_source, created_at
              FROM vendors
              WHERE data_source = ${dataSource}
              ORDER BY created_at ASC
            `
          : await sql`
              SELECT id, name, arabic_name, category, location, whatsapp_number, jar_sku, pass_prefix, data_source, created_at
              FROM vendors
              ORDER BY created_at ASC
            `;

      return jsonResponse({
        ok: true,
        database: 'neon_live',
        vendors: rows,
      });
    }

    const demoVendors = getDemoVendors();
    const filtered =
      dataSource === 'real' ||
      dataSource === 'test' ||
      dataSource === 'simulated'
        ? demoVendors.filter((v) => v.data_source === dataSource)
        : demoVendors;

    return jsonResponse({
      ok: true,
      database: 'demo_fallback',
      vendors: filtered,
    });
  } catch {
    return jsonResponse({ error: 'Failed to load vendors' }, 500);
  }
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const raw = await context.request.text();
    const parsed = parseJsonBody<CreateVendorPayload>(raw);
    if (!parsed.ok) {
      return jsonResponse({ error: parsed.error }, 400);
    }

    const body = parsed.data;
    const name = sanitizeText(body.name, 100);
    if (!name) {
      return jsonResponse({ error: 'Vendor name is required.' }, 400);
    }

    const slugFallback = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || `vendor-${Date.now()}`;

    const id = sanitizeIdentifier(body.id, slugFallback, 48).toLowerCase();
    const arabicName = sanitizeText(body.arabicName ?? body.arabic_name, 100);
    const category =
      sanitizeText(body.category, 80) || 'Al Dhafra Heritage Goods';
    const location = sanitizeText(body.location, 80) || 'Al Dhafra';
    const whatsappNumber =
      normalizePhone(body.whatsappNumber ?? body.whatsapp_number) ||
      '+971569366806';
    const jarSku = sanitizeIdentifier(
      body.jarSku ?? body.jar_sku,
      `LIF-${id.slice(0, 4).toUpperCase()}`,
      32
    );
    const passPrefix = sanitizeIdentifier(
      body.passPrefix ?? body.pass_prefix,
      `MAD-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      32
    );
    const dataSource = sanitizeDataSource(
      body.dataSource ?? body.data_source,
      'real'
    );

    const sql = getDb(context.env);
    if (sql) {
      const inserted = await sql`
        INSERT INTO vendors (id, name, arabic_name, category, location, whatsapp_number, jar_sku, pass_prefix, data_source)
        VALUES (${id}, ${name}, ${arabicName}, ${category}, ${location}, ${whatsappNumber}, ${jarSku}, ${passPrefix}, ${dataSource})
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          arabic_name = EXCLUDED.arabic_name,
          category = EXCLUDED.category,
          location = EXCLUDED.location,
          whatsapp_number = EXCLUDED.whatsapp_number,
          jar_sku = EXCLUDED.jar_sku,
          pass_prefix = EXCLUDED.pass_prefix
        RETURNING id, name, arabic_name, category, location, whatsapp_number, jar_sku, pass_prefix, data_source, created_at
      `;

      return jsonResponse(
        {
          ok: true,
          database: 'neon_live',
          vendor: inserted[0],
        },
        201
      );
    }

    const demoVendors = getDemoVendors();
    const record: DemoVendorRow = {
      id,
      name,
      arabic_name: arabicName,
      category,
      location,
      whatsapp_number: whatsappNumber,
      jar_sku: jarSku,
      pass_prefix: passPrefix,
      data_source: dataSource,
      created_at: new Date().toISOString(),
    };

    const existingIdx = demoVendors.findIndex((v) => v.id === id);
    if (existingIdx >= 0) {
      demoVendors[existingIdx] = record;
    } else {
      demoVendors.push(record);
    }

    return jsonResponse(
      {
        ok: true,
        database: 'demo_fallback',
        vendor: record,
      },
      201
    );
  } catch {
    return jsonResponse({ error: 'Failed to save vendor' }, 500);
  }
}

export async function onRequest(): Promise<Response> {
  return methodNotAllowed('GET, POST, OPTIONS');
}

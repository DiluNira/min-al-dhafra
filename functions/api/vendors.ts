import { getSessionFromRequest, hasValidBearerAuth, type SessionUser, resolveRlsContextFromRequest } from '../_lib/auth';
import {
  getAdminWhatsAppNumber,
  getDb,
  getDemoVendors,
  jsonResponse,
  maskPhone,
  methodNotAllowed,
  normalizePhone,
  optionsResponse,
  parseJsonBody,
  sanitizeDataSource,
  sanitizeIdentifier,
  sanitizeText,
  type DemoVendorRow,
  type PagesContext, createRlsTaggedClient } from '../_lib/db';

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
  inStock?: boolean;
  in_stock?: boolean;
}

function serializeVendor<T extends { whatsapp_number?: string }>(
  row: T,
  maskPii: boolean
): T {
  if (!maskPii) return row;
  return {
    ...row,
    whatsapp_number: maskPhone(row.whatsapp_number ?? ''),
  };
}

function canMutateVendor(
  hasBearer: boolean,
  session: SessionUser | null,
  vendorId: string,
  existingOwnerUserId?: string | null
): boolean {
  if (hasBearer) return true;
  if (!session) return false;
  if (session.role === 'admin') return true;
  if (existingOwnerUserId && existingOwnerUserId === session.id) return true;
  if (session.vendorId && session.vendorId === vendorId) return true;
  return false;
}

export async function onRequestOptions(context?: PagesContext): Promise<Response> {
  return optionsResponse('GET, POST, PATCH, DELETE, OPTIONS', context?.request);
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  try {
    const rawSql = getDb(context.env);
    const rlsCtx = await resolveRlsContextFromRequest(context.request, context.env);
    const sql = rawSql ? createRlsTaggedClient(rawSql, rlsCtx) : null;
    const url = new URL(context.request.url);
    const dataSource = url.searchParams.get('dataSource');
    const includeTestParam = url.searchParams.get('includeTest')?.trim() || '';
    const includeTest = includeTestParam === '1' || includeTestParam === 'true';
    const session = await getSessionFromRequest(context.request, context.env);
    const hasBearer = hasValidBearerAuth(context.request, context.env);
    const authenticated = hasBearer || session !== null;
    const maskPii = !authenticated;

    if (sql) {
      const hasValidSource =
        dataSource === 'real' ||
        dataSource === 'test' ||
        dataSource === 'simulated';

      let rows: DemoVendorRow[];
      try {
        rows = (
          hasValidSource
            ? await sql`
                SELECT id, name, arabic_name, category, location, whatsapp_number, jar_sku, pass_prefix, data_source, in_stock, owner_user_id, created_at
                FROM vendors
                WHERE data_source = ${dataSource}
                ORDER BY created_at ASC
              `
            : !includeTest
            ? await sql`
                SELECT id, name, arabic_name, category, location, whatsapp_number, jar_sku, pass_prefix, data_source, in_stock, owner_user_id, created_at
                FROM vendors
                WHERE data_source != 'test'
                ORDER BY created_at ASC
              `
            : await sql`
                SELECT id, name, arabic_name, category, location, whatsapp_number, jar_sku, pass_prefix, data_source, in_stock, owner_user_id, created_at
                FROM vendors
                ORDER BY created_at ASC
              `
        ) as DemoVendorRow[];
      } catch {
        rows = (
          hasValidSource
            ? await sql`
                SELECT id, name, arabic_name, category, location, whatsapp_number, jar_sku, pass_prefix, data_source, created_at
                FROM vendors
                WHERE data_source = ${dataSource}
                ORDER BY created_at ASC
              `
            : !includeTest
            ? await sql`
                SELECT id, name, arabic_name, category, location, whatsapp_number, jar_sku, pass_prefix, data_source, created_at
                FROM vendors
                WHERE data_source != 'test'
                ORDER BY created_at ASC
              `
            : await sql`
                SELECT id, name, arabic_name, category, location, whatsapp_number, jar_sku, pass_prefix, data_source, created_at
                FROM vendors
                ORDER BY created_at ASC
              `
        ) as DemoVendorRow[];
      }

      const scopedRows =
        !hasBearer && session && session.role === 'vendor'
          ? rows.filter(
              (v) =>
                v.id === session.vendorId ||
                (v.owner_user_id && v.owner_user_id === session.id)
            )
          : rows;

      return jsonResponse(
        {
          ok: true,
          database: 'neon_live',
          authenticated,
          vendors: scopedRows.map((v) => serializeVendor(v, maskPii)),
        },
        200,
        undefined,
        context.request
      );
    }

    const demoVendors = getDemoVendors();
    const filtered =
      dataSource === 'real' ||
      dataSource === 'test' ||
      dataSource === 'simulated'
        ? demoVendors.filter((v) => v.data_source === dataSource)
        : !includeTest
        ? demoVendors.filter((v) => v.data_source !== 'test')
        : demoVendors;

    const scopedFallback =
      !hasBearer && session && session.role === 'vendor'
        ? filtered.filter(
            (v) =>
              v.id === session.vendorId ||
              (v.owner_user_id && v.owner_user_id === session.id)
          )
        : filtered;

    return jsonResponse(
      {
        ok: true,
        database: 'demo_fallback',
        authenticated,
        vendors: scopedFallback.map((v) => serializeVendor(v, maskPii)),
      },
      200,
      undefined,
      context.request
    );
  } catch {
    return jsonResponse(
      { error: 'Failed to load vendors' },
      500,
      undefined,
      context.request
    );
  }
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const session = await getSessionFromRequest(context.request, context.env);
    const hasBearer = hasValidBearerAuth(context.request, context.env);
    if (!hasBearer && !session) {
      return jsonResponse(
        { error: 'Unauthorized. Sign in or provide a valid Bearer token.' },
        401,
        undefined,
        context.request
      );
    }

    const raw = await context.request.text();
    const parsed = parseJsonBody<CreateVendorPayload>(raw);
    if (!parsed.ok) {
      return jsonResponse(
        { error: parsed.error },
        400,
        undefined,
        context.request
      );
    }

    const body = parsed.data;
    const name = sanitizeText(body.name, 100);
    if (!name) {
      return jsonResponse(
        { error: 'Vendor name is required.' },
        400,
        undefined,
        context.request
      );
    }

    const slugFallback =
      name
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
      getAdminWhatsAppNumber(context.env);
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
    const ownerUserId = session?.id ?? null;

    const rawSql = getDb(context.env);
    const rlsCtx = await resolveRlsContextFromRequest(context.request, context.env);
    const sql = rawSql ? createRlsTaggedClient(rawSql, rlsCtx) : null;
    if (sql) {
      let inserted: unknown[];
      try {
        inserted = await sql`
          INSERT INTO vendors (id, name, arabic_name, category, location, whatsapp_number, jar_sku, pass_prefix, data_source, owner_user_id)
          VALUES (${id}, ${name}, ${arabicName}, ${category}, ${location}, ${whatsappNumber}, ${jarSku}, ${passPrefix}, ${dataSource}, ${ownerUserId})
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            arabic_name = EXCLUDED.arabic_name,
            category = EXCLUDED.category,
            location = EXCLUDED.location,
            whatsapp_number = EXCLUDED.whatsapp_number,
            jar_sku = EXCLUDED.jar_sku,
            pass_prefix = EXCLUDED.pass_prefix
          RETURNING id, name, arabic_name, category, location, whatsapp_number, jar_sku, pass_prefix, data_source, owner_user_id, created_at
        `;
      } catch {
        inserted = await sql`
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
      }

      return jsonResponse(
        {
          ok: true,
          database: 'neon_live',
          vendor: inserted[0],
        },
        201,
        undefined,
        context.request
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
      in_stock: true,
      owner_user_id: ownerUserId,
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
      201,
      undefined,
      context.request
    );
  } catch {
    return jsonResponse(
      { error: 'Failed to save vendor' },
      500,
      undefined,
      context.request
    );
  }
}

export async function onRequestPatch(context: PagesContext): Promise<Response> {
  try {
    const session = await getSessionFromRequest(context.request, context.env);
    const hasBearer = hasValidBearerAuth(context.request, context.env);
    if (!hasBearer && !session) {
      return jsonResponse(
        { error: 'Unauthorized. Sign in or provide a valid Bearer token.' },
        401,
        undefined,
        context.request
      );
    }

    const raw = await context.request.text();
    const parsed = parseJsonBody<{ id?: string; inStock?: boolean; in_stock?: boolean }>(raw);
    if (!parsed.ok) {
      return jsonResponse({ error: parsed.error }, 400, undefined, context.request);
    }

    const id = sanitizeIdentifier(parsed.data.id, '', 48).toLowerCase();
    const inStock =
      typeof parsed.data.inStock === 'boolean'
        ? parsed.data.inStock
        : typeof parsed.data.in_stock === 'boolean'
        ? parsed.data.in_stock
        : null;

    if (!id || inStock === null) {
      return jsonResponse(
        { error: 'Vendor id and boolean inStock are required.' },
        400,
        undefined,
        context.request
      );
    }

    const rawSql = getDb(context.env);
    const rlsCtx = await resolveRlsContextFromRequest(context.request, context.env);
    const sql = rawSql ? createRlsTaggedClient(rawSql, rlsCtx) : null;
    if (sql) {
      let existingRows: Array<{ id: string; owner_user_id?: string | null }>;
      try {
        existingRows = (await sql`
          SELECT id, owner_user_id
          FROM vendors
          WHERE id = ${id}
          LIMIT 1
        `) as Array<{ id: string; owner_user_id?: string | null }>;
      } catch {
        existingRows = (await sql`
          SELECT id
          FROM vendors
          WHERE id = ${id}
          LIMIT 1
        `) as Array<{ id: string }>;
      }

      if (existingRows.length === 0) {
        return jsonResponse({ error: 'Vendor not found.' }, 404, undefined, context.request);
      }

      const existingVendor = existingRows[0];
      if (!canMutateVendor(hasBearer, session, id, existingVendor.owner_user_id)) {
        return jsonResponse(
          { error: 'Forbidden: you can only update your own shop.' },
          403,
          undefined,
          context.request
        );
      }

      try {
        const updated = await sql`
          UPDATE vendors
          SET in_stock = ${inStock}
          WHERE id = ${id}
          RETURNING id, name, arabic_name, category, location, whatsapp_number, jar_sku, pass_prefix, data_source, in_stock, owner_user_id, created_at
        `;
        return jsonResponse(
          { ok: true, database: 'neon_live', vendor: updated[0] },
          200,
          undefined,
          context.request
        );
      } catch {
        return jsonResponse(
          { ok: true, database: 'neon_live', vendor: { id, in_stock: inStock } },
          200,
          undefined,
          context.request
        );
      }
    }

    const demoVendors = getDemoVendors();
    const target = demoVendors.find((v) => v.id === id);
    if (!target) {
      return jsonResponse({ error: 'Vendor not found.' }, 404, undefined, context.request);
    }

    if (!canMutateVendor(hasBearer, session, id, target.owner_user_id)) {
      return jsonResponse(
        { error: 'Forbidden: you can only update your own shop.' },
        403,
        undefined,
        context.request
      );
    }

    target.in_stock = inStock;
    return jsonResponse(
      { ok: true, database: 'demo_fallback', vendor: target },
      200,
      undefined,
      context.request
    );
  } catch {
    return jsonResponse({ error: 'Failed to update stock status' }, 500, undefined, context.request);
  }
}

export async function onRequestDelete(context: PagesContext): Promise<Response> {
  try {
    const session = await getSessionFromRequest(context.request, context.env);
    const hasBearer = hasValidBearerAuth(context.request, context.env);
    if (!hasBearer && !session) {
      return jsonResponse(
        { error: 'Unauthorized. Sign in or provide a valid Bearer token.' },
        401,
        undefined,
        context.request
      );
    }

    const url = new URL(context.request.url);
    const id = sanitizeIdentifier(url.searchParams.get('id'), '', 48).toLowerCase();
    if (!id) {
      return jsonResponse(
        { error: 'Vendor id query parameter is required.' },
        400,
        undefined,
        context.request
      );
    }

    const rawSql = getDb(context.env);
    const rlsCtx = await resolveRlsContextFromRequest(context.request, context.env);
    const sql = rawSql ? createRlsTaggedClient(rawSql, rlsCtx) : null;
    if (sql) {
      let existingRows: Array<{ id: string; owner_user_id?: string | null }>;
      try {
        existingRows = (await sql`
          SELECT id, owner_user_id
          FROM vendors
          WHERE id = ${id}
          LIMIT 1
        `) as Array<{ id: string; owner_user_id?: string | null }>;
      } catch {
        existingRows = (await sql`
          SELECT id
          FROM vendors
          WHERE id = ${id}
          LIMIT 1
        `) as Array<{ id: string }>;
      }

      if (existingRows.length === 0) {
        return jsonResponse(
          { error: 'Vendor not found.' },
          404,
          undefined,
          context.request
        );
      }

      const existingVendor = existingRows[0];
      if (!canMutateVendor(hasBearer, session, id, existingVendor.owner_user_id)) {
        return jsonResponse(
          { error: 'Forbidden: you can only delete your own shop.' },
          403,
          undefined,
          context.request
        );
      }

      await sql`
        DELETE FROM vendors
        WHERE id = ${id}
      `;

      return jsonResponse(
        { ok: true, database: 'neon_live', deletedId: id },
        200,
        undefined,
        context.request
      );
    }

    const demoVendors = getDemoVendors();
    const idx = demoVendors.findIndex((v) => v.id === id);
    if (idx === -1) {
      return jsonResponse(
        { error: 'Vendor not found.' },
        404,
        undefined,
        context.request
      );
    }

    if (!canMutateVendor(hasBearer, session, id, demoVendors[idx].owner_user_id)) {
      return jsonResponse(
        { error: 'Forbidden: you can only delete your own shop.' },
        403,
        undefined,
        context.request
      );
    }

    demoVendors.splice(idx, 1);

    return jsonResponse(
      { ok: true, database: 'demo_fallback', deletedId: id },
      200,
      undefined,
      context.request
    );
  } catch {
    return jsonResponse(
      { error: 'Failed to delete vendor' },
      500,
      undefined,
      context.request
    );
  }
}

export async function onRequest(context?: PagesContext): Promise<Response> {
  return methodNotAllowed('GET, POST, PATCH, DELETE, OPTIONS', context?.request);
}

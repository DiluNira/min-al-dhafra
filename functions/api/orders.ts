import { isAuthenticatedOrBearer, resolveRlsContextFromRequest } from '../_lib/auth';
import {
  calculateSplit,
  dbStatusToUiStage,
  getDb,
  getDemoOrders,
  jsonResponse,
  maskCustomerName,
  maskPhone,
  methodNotAllowed,
  normalizePhone,
  optionsResponse,
  parseJsonBody,
  sanitizeDataSource,
  sanitizeIdentifier,
  sanitizeText,
  uiStageToDbStatus,
  type DbOrderStatus,
  type DemoOrderRow,
  type PagesContext, createRlsTaggedClient } from '../_lib/db';

interface CreateOrderPayload {
  id?: string;
  vendorId?: string;
  vendor_id?: string;
  customerName?: string;
  customer_name?: string;
  customerPhone?: string;
  customer_phone?: string;
  customerCity?: string;
  customer_city?: string;
  touristCity?: string;
  itemName?: string;
  item_name?: string;
  items?: string;
  totalAed?: number;
  total_aed?: number;
  status?: string;
  stage?: string;
  runnerName?: string;
  runner_name?: string;
  dataSource?: string;
  data_source?: string;
}

interface PatchOrderPayload {
  id?: string;
  orderId?: string;
  status?: string;
  stage?: string;
  runnerName?: string;
  runner_name?: string;
}

function serializeOrder(row: DemoOrderRow, maskPii = false) {
  const customerName = maskPii
    ? maskCustomerName(row.customer_name)
    : row.customer_name;
  const customerPhone = maskPii
    ? maskPhone(row.customer_phone)
    : row.customer_phone;

  return {
    ...row,
    customer_name: customerName,
    customer_phone: customerPhone,
    vendorId: row.vendor_id,
    customerName,
    customerPhone,
    touristCity: row.customer_city,
    items: row.item_name,
    totalAed: Number(row.total_aed),
    familyShareAed: Number(row.family_share_aed),
    runnerShareAed: Number(row.runner_share_aed),
    platformShareAed: Number(row.platform_share_aed),
    runnerName: row.runner_name,
    stage: dbStatusToUiStage(row.status),
    dataSource: row.data_source,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function onRequestOptions(context?: PagesContext): Promise<Response> {
  return optionsResponse('GET, POST, PATCH, DELETE, OPTIONS', context?.request);
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  try {
    const url = new URL(context.request.url);
    const vendorId = url.searchParams.get('vendorId')?.trim() || '';
    const dataSource = url.searchParams.get('dataSource')?.trim() || '';
    const includeTestParam = url.searchParams.get('includeTest')?.trim() || '';
    const includeTest = includeTestParam === '1' || includeTestParam === 'true';
    const authenticated = await isAuthenticatedOrBearer(
      context.request,
      context.env
    );
    const maskPii = !authenticated;
    const rawSql = getDb(context.env);
    const rlsCtx = await resolveRlsContextFromRequest(context.request, context.env);
    const sql = rawSql ? createRlsTaggedClient(rawSql, rlsCtx) : null;

    if (sql) {
      let rows: DemoOrderRow[];
      const hasValidSource =
        dataSource === 'real' ||
        dataSource === 'test' ||
        dataSource === 'simulated';

      if (vendorId && hasValidSource) {
        rows = (await sql`
          SELECT id, vendor_id, customer_name, customer_phone, customer_city, item_name,
                 total_aed, family_share_aed, runner_share_aed, platform_share_aed,
                 status, runner_name, data_source, created_at, updated_at
          FROM orders
          WHERE vendor_id = ${vendorId} AND data_source = ${dataSource}
          ORDER BY created_at DESC
          LIMIT 100
        `) as DemoOrderRow[];
      } else if (vendorId && !includeTest) {
        rows = (await sql`
          SELECT id, vendor_id, customer_name, customer_phone, customer_city, item_name,
                 total_aed, family_share_aed, runner_share_aed, platform_share_aed,
                 status, runner_name, data_source, created_at, updated_at
          FROM orders
          WHERE vendor_id = ${vendorId} AND data_source != 'test'
          ORDER BY created_at DESC
          LIMIT 100
        `) as DemoOrderRow[];
      } else if (vendorId) {
        rows = (await sql`
          SELECT id, vendor_id, customer_name, customer_phone, customer_city, item_name,
                 total_aed, family_share_aed, runner_share_aed, platform_share_aed,
                 status, runner_name, data_source, created_at, updated_at
          FROM orders
          WHERE vendor_id = ${vendorId}
          ORDER BY created_at DESC
          LIMIT 100
        `) as DemoOrderRow[];
      } else if (hasValidSource) {
        rows = (await sql`
          SELECT id, vendor_id, customer_name, customer_phone, customer_city, item_name,
                 total_aed, family_share_aed, runner_share_aed, platform_share_aed,
                 status, runner_name, data_source, created_at, updated_at
          FROM orders
          WHERE data_source = ${dataSource}
          ORDER BY created_at DESC
          LIMIT 100
        `) as DemoOrderRow[];
      } else if (!includeTest) {
        rows = (await sql`
          SELECT id, vendor_id, customer_name, customer_phone, customer_city, item_name,
                 total_aed, family_share_aed, runner_share_aed, platform_share_aed,
                 status, runner_name, data_source, created_at, updated_at
          FROM orders
          WHERE data_source != 'test'
          ORDER BY created_at DESC
          LIMIT 100
        `) as DemoOrderRow[];
      } else {
        rows = (await sql`
          SELECT id, vendor_id, customer_name, customer_phone, customer_city, item_name,
                 total_aed, family_share_aed, runner_share_aed, platform_share_aed,
                 status, runner_name, data_source, created_at, updated_at
          FROM orders
          ORDER BY created_at DESC
          LIMIT 100
        `) as DemoOrderRow[];
      }

      return jsonResponse(
        {
          ok: true,
          database: 'neon_live',
          authenticated,
          orders: rows.map((row) => serializeOrder(row, maskPii)),
        },
        200,
        undefined,
        context.request
      );
    }

    let demoOrders = getDemoOrders();
    if (vendorId) {
      demoOrders = demoOrders.filter((o) => o.vendor_id === vendorId);
    }
    if (
      dataSource === 'real' ||
      dataSource === 'test' ||
      dataSource === 'simulated'
    ) {
      demoOrders = demoOrders.filter((o) => o.data_source === dataSource);
    } else if (!includeTest) {
      demoOrders = demoOrders.filter((o) => o.data_source !== 'test');
    }

    return jsonResponse(
      {
        ok: true,
        database: 'demo_fallback',
        authenticated,
        orders: demoOrders.map((row) => serializeOrder(row, maskPii)),
      },
      200,
      undefined,
      context.request
    );
  } catch {
    return jsonResponse(
      { error: 'Failed to load orders' },
      500,
      undefined,
      context.request
    );
  }
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const raw = await context.request.text();
    const parsed = parseJsonBody<CreateOrderPayload>(raw);
    if (!parsed.ok) {
      return jsonResponse(
        { error: parsed.error },
        400,
        undefined,
        context.request
      );
    }

    const authorized = await isAuthenticatedOrBearer(
      context.request,
      context.env
    );

    const body = parsed.data;
    const vendorId = sanitizeIdentifier(
      body.vendorId ?? body.vendor_id,
      'umm-saeed',
      48
    );
    const itemName = sanitizeText(
      body.itemName ?? body.item_name ?? body.items,
      160
    );
    const rawTotal = Number(body.totalAed ?? body.total_aed);

    if (!itemName) {
      return jsonResponse(
        { error: 'Item name is required.' },
        400,
        undefined,
        context.request
      );
    }
    if (!Number.isFinite(rawTotal) || rawTotal < 1 || rawTotal > 50_000) {
      return jsonResponse(
        { error: 'totalAed must be a number between 1 and 50000.' },
        400,
        undefined,
        context.request
      );
    }

    const totalAed = Math.round(rawTotal);
    // Server-side 80/10/10 split computation (never trust client splits)
    const { familyShareAed, runnerShareAed, platformShareAed } =
      calculateSplit(totalAed);

    const id = sanitizeIdentifier(
      body.id,
      `ORD-${Math.floor(8900 + Math.random() * 9000)}`,
      32
    );
    const customerName =
      sanitizeText(body.customerName ?? body.customer_name, 80) ||
      'Festival Guest';
    const customerPhone = normalizePhone(
      body.customerPhone ?? body.customer_phone
    );
    const customerCity =
      sanitizeText(
        body.customerCity ?? body.customer_city ?? body.touristCity,
        60
      ) || 'Dubai';
    // Public unauthenticated reorders always start at 'new'; only authenticated sessions can set other statuses
    const status: DbOrderStatus = authorized
      ? uiStageToDbStatus(body.status ?? body.stage)
      : 'new';
    const runnerName =
      sanitizeText(body.runnerName ?? body.runner_name, 80) ||
      'Khaled Al Mazrouei';
    const dataSource = sanitizeDataSource(
      body.dataSource ?? body.data_source,
      'real'
    );

    const rawSql = getDb(context.env);
    const rlsCtx = await resolveRlsContextFromRequest(context.request, context.env);
    const sql = rawSql ? createRlsTaggedClient(rawSql, rlsCtx) : null;
    if (sql) {
      let inserted: DemoOrderRow[];
      if (authorized) {
        inserted = (await sql`
          INSERT INTO orders (
            id, vendor_id, customer_name, customer_phone, customer_city, item_name,
            total_aed, family_share_aed, runner_share_aed, platform_share_aed,
            status, runner_name, data_source
          )
          VALUES (
            ${id}, ${vendorId}, ${customerName}, ${customerPhone}, ${customerCity}, ${itemName},
            ${totalAed}, ${familyShareAed}, ${runnerShareAed}, ${platformShareAed},
            ${status}, ${runnerName}, ${dataSource}
          )
          ON CONFLICT (id) DO UPDATE SET
            status = EXCLUDED.status,
            runner_name = EXCLUDED.runner_name,
            updated_at = NOW()
          RETURNING id, vendor_id, customer_name, customer_phone, customer_city, item_name,
                    total_aed, family_share_aed, runner_share_aed, platform_share_aed,
                    status, runner_name, data_source, created_at, updated_at
        `) as DemoOrderRow[];
      } else {
        inserted = (await sql`
          INSERT INTO orders (
            id, vendor_id, customer_name, customer_phone, customer_city, item_name,
            total_aed, family_share_aed, runner_share_aed, platform_share_aed,
            status, runner_name, data_source
          )
          VALUES (
            ${id}, ${vendorId}, ${customerName}, ${customerPhone}, ${customerCity}, ${itemName},
            ${totalAed}, ${familyShareAed}, ${runnerShareAed}, ${platformShareAed},
            ${status}, ${runnerName}, ${dataSource}
          )
          ON CONFLICT (id) DO NOTHING
          RETURNING id, vendor_id, customer_name, customer_phone, customer_city, item_name,
                    total_aed, family_share_aed, runner_share_aed, platform_share_aed,
                    status, runner_name, data_source, created_at, updated_at
        `) as DemoOrderRow[];

        if (inserted.length === 0) {
          return jsonResponse(
            {
              error:
                'Order ID already exists. Sign in to update an existing order.',
            },
            409,
            undefined,
            context.request
          );
        }
      }

      return jsonResponse(
        {
          ok: true,
          database: 'neon_live',
          order: serializeOrder(inserted[0], false),
        },
        201,
        undefined,
        context.request
      );
    }

    const nowIso = new Date().toISOString();
    const record: DemoOrderRow = {
      id,
      vendor_id: vendorId,
      customer_name: customerName,
      customer_phone: customerPhone,
      customer_city: customerCity,
      item_name: itemName,
      total_aed: totalAed,
      family_share_aed: familyShareAed,
      runner_share_aed: runnerShareAed,
      platform_share_aed: platformShareAed,
      status,
      runner_name: runnerName,
      data_source: dataSource,
      created_at: nowIso,
      updated_at: nowIso,
    };

    const demoOrders = getDemoOrders();
    const existingIdx = demoOrders.findIndex((o) => o.id === id);
    if (existingIdx >= 0) {
      if (!authorized) {
        return jsonResponse(
          {
            error:
              'Order ID already exists. Sign in to update an existing order.',
          },
          409,
          undefined,
          context.request
        );
      }
      demoOrders[existingIdx] = record;
    } else {
      demoOrders.unshift(record);
    }

    return jsonResponse(
      {
        ok: true,
        database: 'demo_fallback',
        order: serializeOrder(record, false),
      },
      201,
      undefined,
      context.request
    );
  } catch {
    return jsonResponse(
      { error: 'Failed to create order' },
      500,
      undefined,
      context.request
    );
  }
}

export async function onRequestPatch(context: PagesContext): Promise<Response> {
  try {
    const authorized = await isAuthenticatedOrBearer(
      context.request,
      context.env
    );
    if (!authorized) {
      return jsonResponse(
        { error: 'Unauthorized. Sign in or provide a valid Bearer token.' },
        401,
        undefined,
        context.request
      );
    }

    const raw = await context.request.text();
    const parsed = parseJsonBody<PatchOrderPayload>(raw);
    if (!parsed.ok) {
      return jsonResponse(
        { error: parsed.error },
        400,
        undefined,
        context.request
      );
    }

    const body = parsed.data;
    const id = sanitizeIdentifier(body.id ?? body.orderId, '', 32);
    if (!id) {
      return jsonResponse(
        { error: 'Order id is required.' },
        400,
        undefined,
        context.request
      );
    }

    const hasStatus = body.status !== undefined || body.stage !== undefined;
    const nextStatus = hasStatus
      ? uiStageToDbStatus(body.status ?? body.stage)
      : null;
    const rawRunner = body.runnerName ?? body.runner_name;
    const nextRunner =
      typeof rawRunner === 'string' && rawRunner.trim().length > 0
        ? sanitizeText(rawRunner, 80)
        : null;

    if (!nextStatus && !nextRunner) {
      return jsonResponse(
        { error: 'Provide status/stage or runnerName to update.' },
        400,
        undefined,
        context.request
      );
    }

    const rawSql = getDb(context.env);
    const rlsCtx = await resolveRlsContextFromRequest(context.request, context.env);
    const sql = rawSql ? createRlsTaggedClient(rawSql, rlsCtx) : null;
    if (sql) {
      const updated = (await sql`
        UPDATE orders
        SET
          status = COALESCE(${nextStatus}, status),
          runner_name = COALESCE(${nextRunner}, runner_name),
          updated_at = NOW()
        WHERE id = ${id}
        RETURNING id, vendor_id, customer_name, customer_phone, customer_city, item_name,
                  total_aed, family_share_aed, runner_share_aed, platform_share_aed,
                  status, runner_name, data_source, created_at, updated_at
      `) as DemoOrderRow[];

      if (updated.length === 0) {
        return jsonResponse(
          { error: 'Order not found.' },
          404,
          undefined,
          context.request
        );
      }

      return jsonResponse(
        {
          ok: true,
          database: 'neon_live',
          order: serializeOrder(updated[0], false),
        },
        200,
        undefined,
        context.request
      );
    }

    const demoOrders = getDemoOrders();
    const target = demoOrders.find((o) => o.id === id);
    if (!target) {
      return jsonResponse(
        { error: 'Order not found.' },
        404,
        undefined,
        context.request
      );
    }

    if (nextStatus) target.status = nextStatus;
    if (nextRunner) target.runner_name = nextRunner;
    target.updated_at = new Date().toISOString();

    return jsonResponse(
      {
        ok: true,
        database: 'demo_fallback',
        order: serializeOrder(target, false),
      },
      200,
      undefined,
      context.request
    );
  } catch {
    return jsonResponse(
      { error: 'Failed to update order' },
      500,
      undefined,
      context.request
    );
  }
}

export async function onRequestDelete(context: PagesContext): Promise<Response> {
  try {
    const authorized = await isAuthenticatedOrBearer(
      context.request,
      context.env
    );
    if (!authorized) {
      return jsonResponse(
        { error: 'Unauthorized. Sign in or provide a valid Bearer token.' },
        401,
        undefined,
        context.request
      );
    }

    const url = new URL(context.request.url);
    const id = sanitizeIdentifier(url.searchParams.get('id'), '', 32);
    if (!id) {
      return jsonResponse(
        { error: 'Order id query parameter is required.' },
        400,
        undefined,
        context.request
      );
    }

    const rawSql = getDb(context.env);
    const rlsCtx = await resolveRlsContextFromRequest(context.request, context.env);
    const sql = rawSql ? createRlsTaggedClient(rawSql, rlsCtx) : null;
    if (sql) {
      const deleted = (await sql`
        DELETE FROM orders
        WHERE id = ${id}
        RETURNING id
      `) as Array<{ id: string }>;

      if (deleted.length === 0) {
        return jsonResponse(
          { error: 'Order not found.' },
          404,
          undefined,
          context.request
        );
      }

      return jsonResponse(
        { ok: true, database: 'neon_live', deletedId: id },
        200,
        undefined,
        context.request
      );
    }

    const demoOrders = getDemoOrders();
    const idx = demoOrders.findIndex((o) => o.id === id);
    if (idx === -1) {
      return jsonResponse(
        { error: 'Order not found.' },
        404,
        undefined,
        context.request
      );
    }
    demoOrders.splice(idx, 1);

    return jsonResponse(
      { ok: true, database: 'demo_fallback', deletedId: id },
      200,
      undefined,
      context.request
    );
  } catch {
    return jsonResponse(
      { error: 'Failed to delete order' },
      500,
      undefined,
      context.request
    );
  }
}

export async function onRequest(context?: PagesContext): Promise<Response> {
  return methodNotAllowed('GET, POST, PATCH, DELETE, OPTIONS', context?.request);
}

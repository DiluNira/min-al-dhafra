import {
  getDb,
  jsonResponse,
  methodNotAllowed,
  optionsResponse,
  type DatabaseMode,
  type PagesContext,
} from '../_lib/db';

export async function onRequestOptions(context?: PagesContext): Promise<Response> {
  return optionsResponse('GET, OPTIONS', context?.request);
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const sql = getDb(context.env);
  let database: DatabaseMode = 'demo_fallback';

  if (sql) {
    try {
      await sql`SELECT 1 AS ok`;
      database = 'neon_live';
    } catch {
      database = 'demo_fallback';
    }
  }

  return jsonResponse({
    ok: true,
    database,
    timestamp: new Date().toISOString(),
  });
}

export async function onRequest(context?: PagesContext): Promise<Response> {
  return methodNotAllowed('GET, OPTIONS', context?.request);
}

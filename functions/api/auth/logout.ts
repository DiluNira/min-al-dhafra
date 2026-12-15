import { buildClearSessionCookieHeader } from '../../_lib/auth';
import {
  jsonResponse,
  methodNotAllowed,
  optionsResponse,
  type PagesContext,
} from '../../_lib/db';

export async function onRequestOptions(): Promise<Response> {
  return optionsResponse('POST, OPTIONS');
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  return jsonResponse(
    { ok: true, authenticated: false },
    200,
    { 'Set-Cookie': buildClearSessionCookieHeader(context.request) }
  );
}

export async function onRequest(): Promise<Response> {
  return methodNotAllowed('POST, OPTIONS');
}

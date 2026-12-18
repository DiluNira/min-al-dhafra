import { getSessionFromRequest } from '../../_lib/auth';
import {
  getDatabaseMode,
  jsonResponse,
  methodNotAllowed,
  optionsResponse,
  type PagesContext,
} from '../../_lib/db';

export async function onRequestOptions(context?: PagesContext): Promise<Response> {
  return optionsResponse('GET, OPTIONS', context?.request);
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const database = getDatabaseMode(context.env);
  const session = await getSessionFromRequest(context.request, context.env);

  if (!session) {
    return jsonResponse({
      authenticated: false,
      user: null,
      database,
    });
  }

  return jsonResponse({
    authenticated: true,
    database,
    user: {
      id: session.id,
      name: session.name,
      phone: session.phone,
      email: session.email,
      role: session.role,
      vendorId: session.vendorId,
    },
  });
}

export async function onRequest(context?: PagesContext): Promise<Response> {
  return methodNotAllowed('GET, OPTIONS', context?.request);
}

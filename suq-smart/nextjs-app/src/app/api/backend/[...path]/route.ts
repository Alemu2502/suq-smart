import { NextResponse } from 'next/server';

const ALLOWED_PATHS = new Set([
  'auth/register',
  'auth/sign-in',
  'auth/session',
  'auth/sign-out',
  'auth/pin/owner',
  'auth/pin/cashier',
  'sync/push',
]);

type RouteContext = { params: Promise<{ path: string[] }> };

async function proxy(request: Request, context: RouteContext): Promise<Response> {
  const { path } = await context.params;
  const backendPath = path.join('/');
  if (!ALLOWED_PATHS.has(backendPath)) {
    return NextResponse.json({ message: 'Backend route not found' }, { status: 404 });
  }

  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) {
    return NextResponse.json({ message: 'Backend API is not configured' }, { status: 503 });
  }

  const headers = new Headers();
  const contentType = request.headers.get('content-type');
  const sessionCookie = request.headers.get('cookie')
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('suq_session='));
  if (contentType) headers.set('Content-Type', contentType);
  if (sessionCookie) headers.set('Cookie', sessionCookie);

  try {
    const response = await fetch(`${apiUrl.replace(/\/+$/, '')}/api/${backendPath}`, {
      method: request.method,
      headers,
      ...(request.method === 'GET' || request.method === 'HEAD'
        ? {}
        : { body: await request.arrayBuffer() }),
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    });
    const responseHeaders = new Headers();
    const responseType = response.headers.get('content-type');
    const setCookie = response.headers.get('set-cookie');
    if (responseType) responseHeaders.set('Content-Type', responseType);
    if (setCookie) responseHeaders.set('Set-Cookie', setCookie);
    responseHeaders.set('Cache-Control', 'no-store');
    return new Response(response.body, {
      status: response.status,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json({ message: 'Backend API is unavailable' }, { status: 503 });
  }
}

export async function GET(request: Request, context: RouteContext): Promise<Response> {
  return proxy(request, context);
}

export async function POST(request: Request, context: RouteContext): Promise<Response> {
  return proxy(request, context);
}

// import { NextResponse } from 'next/server';

// const ALLOWED_PATHS = new Set([
//   'auth/register',
//   'auth/sign-in',
//   'auth/sign-in-helper',
//   'auth/send-otp',
//   'auth/verify-otp',
//   'auth/session',
//   'auth/sign-out',
//   'auth/password/change',
//   'auth/password/reset',
//   'auth/pin/owner',
//   'auth/pin/cashier',
//   'auth/pin/verify',
//   'auth/telegram/link-token',
//   'sync/push',
//   'sync/pull',
//   'ai/scan-ledger',
// ]);

// type RouteContext = { params: Promise<{ path: string[] }> };

// function resolveBackendBaseUrl(): string {
//   return (
//     process.env.BACKEND_API_URL ||
//     process.env.NEXT_PUBLIC_API_URL ||
//     (process.env.NODE_ENV !== 'production' ? 'http://localhost:8787' : '')
//   ).trim();
// }

// async function proxy(request: Request, context: RouteContext): Promise<Response> {
//   const { path } = await context.params;
//   const backendPath = path.join('/');
//   if (!ALLOWED_PATHS.has(backendPath)) {
//     return NextResponse.json({ message: 'Backend route not found' }, { status: 404 });
//   }

//   const apiUrl = resolveBackendBaseUrl();
//   if (!apiUrl) {
//     return NextResponse.json({ message: 'Backend API is not configured' }, { status: 503 });
//   }

//   const reqProto =
//     request.headers.get('x-forwarded-proto')?.split(',')[0].trim() ||
//     new URL(request.url).protocol.replace(':', '');

//   const headers = new Headers();
//   const contentType = request.headers.get('content-type');
//   const deviceId = request.headers.get('x-device-id');
//   const sessionCookie = request.headers.get('cookie')
//     ?.split(';')
//     .map((part) => part.trim())
//     .find((part) => part.startsWith('suq_session='));
//   if (contentType) headers.set('Content-Type', contentType);
//   if (deviceId) headers.set('X-Device-Id', deviceId);
//   if (sessionCookie) headers.set('Cookie', sessionCookie);
//   headers.set('X-Forwarded-Proto', reqProto);

//   try {
//     const response = await fetch(`${apiUrl.replace(/\/+$/, '')}/api/${backendPath}`, {
//       method: request.method,
//       headers,
//       ...(request.method === 'GET' || request.method === 'HEAD'
//         ? {}
//         : { body: await request.arrayBuffer() }),
//       cache: 'no-store',
//       redirect: 'manual',
//       signal: AbortSignal.timeout(15000),
//     });
//     const responseHeaders = new Headers();
//     const responseType = response.headers.get('content-type');
//     const setCookie = response.headers.get('set-cookie');
//     if (responseType) responseHeaders.set('Content-Type', responseType);
//     if (setCookie) {
//       const normalizedCookie =
//         reqProto === 'https'
//           ? setCookie
//           : setCookie.replace(/;\s*Secure/gi, '');
//       responseHeaders.set('Set-Cookie', normalizedCookie);
//     }
//     responseHeaders.set('Cache-Control', 'no-store');
//     return new Response(response.body, {
//       status: response.status,
//       headers: responseHeaders,
//     });
//   } catch {
//     return NextResponse.json({ message: 'Backend API is unavailable' }, { status: 503 });
//   }
// }

// export async function GET(request: Request, context: RouteContext): Promise<Response> {
//   return proxy(request, context);
// }

// export async function POST(request: Request, context: RouteContext): Promise<Response> {
//   return proxy(request, context);
// }



import { NextResponse } from 'next/server';

const ALLOWED_PATHS = new Set([
  'auth/register',
  'auth/sign-in',
  'auth/sign-in-helper',
  'auth/send-otp',
  'auth/verify-otp',
  'auth/session',
  'auth/sign-out',
  'auth/password/change',
  'auth/password/reset',
  'auth/pin/owner',
  'auth/pin/cashier',
  'auth/pin/verify',
  'auth/telegram/link-token',
  'sync/push',
  'sync/pull',
  'ai/scan-ledger',
  'payments/verify-tx',
  'payments/incoming',
  'payments/settings',
]);

type RouteContext = { params: Promise<{ path: string[] }> };

function resolveBackendBaseUrl(): string {
  return (
    process.env.BACKEND_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    (process.env.NODE_ENV !== 'production' ? 'http://localhost:8787' : '')
  ).trim();
}

async function proxy(request: Request, context: RouteContext): Promise<Response> {
  const { path } = await context.params;
  const backendPath = path.join('/');
  if (!ALLOWED_PATHS.has(backendPath)) {
    return NextResponse.json({ message: 'Backend route not found' }, { status: 404 });
  }

  const apiUrl = resolveBackendBaseUrl();
  if (!apiUrl) {
    return NextResponse.json({ message: 'Backend API is not configured' }, { status: 503 });
  }

  const reqProto =
    request.headers.get('x-forwarded-proto')?.split(',')[0].trim() ||
    new URL(request.url).protocol.replace(':', '');

  const headers = new Headers();
  const contentType = request.headers.get('content-type');
  const deviceId = request.headers.get('x-device-id');
  const sessionCookie = request.headers.get('cookie')
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('suq_session='));
  if (contentType) headers.set('Content-Type', contentType);
  if (deviceId) headers.set('X-Device-Id', deviceId);
  if (sessionCookie) headers.set('Cookie', sessionCookie);
  headers.set('X-Forwarded-Proto', reqProto);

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
    if (setCookie) {
      const normalizedCookie =
        reqProto === 'https'
          ? setCookie
          : setCookie.replace(/;\s*Secure/gi, '');
      responseHeaders.set('Set-Cookie', normalizedCookie);
    }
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

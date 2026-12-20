import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > 7_200_000) {
    return NextResponse.json({ error: 'Photo is too large' }, { status: 413 });
  }
  const apiUrl = (
    process.env.BACKEND_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    (process.env.NODE_ENV !== 'production' ? 'http://localhost:8787' : '')
  ).trim();
  if (!apiUrl) {
    return NextResponse.json({ error: 'AI scan service is not configured' }, { status: 503 });
  }

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== 'object' || !('imageDataUrl' in body) || typeof body.imageDataUrl !== 'string') {
    return NextResponse.json({ error: 'A photo is required' }, { status: 400 });
  }
  if (body.imageDataUrl.length > 7_000_000) {
    return NextResponse.json({ error: 'Photo is too large' }, { status: 413 });
  }

  try {
    const response = await fetch(`${apiUrl.replace(/\/+$/, '')}/api/ai/scan-ledger`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageDataUrl: body.imageDataUrl }),
      signal: AbortSignal.timeout(20000),
    });
    const result: unknown = await response.json();
    return NextResponse.json(result, { status: response.status });
  } catch {
    return NextResponse.json({ error: 'AI scan service is unavailable' }, { status: 503 });
  }
}

import { NextResponse, type NextRequest } from 'next/server';

// Read-only proxy so the top-bar reminder badge can poll the signed-in user's due reminders.
export async function GET(request: NextRequest) {
  const target = new URL('/internal-tickets/reminders/mine', process.env.API_URL ?? 'http://localhost:3000');
  try {
    const response = await fetch(target, { cache: 'no-store', headers: { Accept: 'application/json', cookie: request.headers.get('cookie') ?? '' } });
    return new NextResponse(await response.text(), { status: response.status, headers: { 'content-type': response.headers.get('content-type') ?? 'application/json' } });
  } catch {
    return NextResponse.json({ code: 'REMINDERS_UNAVAILABLE' }, { status: 503 });
  }
}

const allowedOrigin = Deno.env.get('APP_ORIGIN') ?? 'http://localhost:4200';
const formbricksBaseUrl = (Deno.env.get('FORMBRICKS_BASE_URL') ?? 'https://app.formbricks.com').replace(/\/$/, '');

function corsHeaders(origin: string | null): HeadersInit {
  return {
    'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Origin': origin === allowedOrigin ? allowedOrigin : 'null',
    'Vary': 'Origin',
  };
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get('origin');
  const headers = corsHeaders(origin);

  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers });
  }

  if (origin && origin !== allowedOrigin) {
    return Response.json({ message: 'Origin not allowed.' }, { status: 403, headers });
  }

  if (request.method !== 'POST') {
    return Response.json({ message: 'Method not allowed.' }, { status: 405, headers });
  }

  const apiKey = Deno.env.get('FORMBRICKS_API_KEY');
  if (!apiKey) {
    return Response.json({ message: 'Formbricks is not configured.' }, { status: 503, headers });
  }

  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) {
    return Response.json({ message: 'Sign in is required.' }, { status: 401, headers });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (!supabaseUrl || !supabaseAnonKey) {
    return Response.json({ message: 'Supabase authentication is not configured.' }, { status: 503, headers });
  }

  try {
    const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: supabaseAnonKey, authorization },
    });
    if (!authResponse.ok) {
      return Response.json({ message: 'Your session is invalid or expired. Please sign in again.' }, { status: 401, headers });
    }
  } catch {
    return Response.json({ message: 'Could not verify your Supabase session.' }, { status: 502, headers });
  }

  let input: { action?: unknown; payload?: unknown };
  try {
    input = await request.json();
  } catch {
    return Response.json({ message: 'Request body must be valid JSON.' }, { status: 400, headers });
  }

  let method: 'GET' | 'POST';
  let endpoint = `${formbricksBaseUrl}/api/v1/management/surveys`;
  let body: string | undefined;
  if (input.action === 'list-surveys') {
    method = 'GET';
  } else if (input.action === 'get-survey' && typeof input.surveyId === 'string' && input.surveyId.trim()) {
    method = 'GET';
    endpoint += `/${encodeURIComponent(input.surveyId.trim())}`;
  } else if (input.action === 'create-survey' && input.payload && typeof input.payload === 'object' && !Array.isArray(input.payload)) {
    method = 'POST';
    body = JSON.stringify(input.payload);
  } else {
    return Response.json({ message: 'Unsupported Formbricks action.' }, { status: 400, headers });
  }

  try {
    const response = await fetch(endpoint, {
      method,
      headers: {
        'x-api-key': apiKey,
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      body,
    });
    const responseBody = await response.text();

    return new Response(responseBody, {
      status: response.status,
      headers: { ...headers, 'content-type': response.headers.get('content-type') ?? 'application/json' },
    });
  } catch {
    return Response.json({ message: 'Could not reach Formbricks. Please try again.' }, { status: 502, headers });
  }
});

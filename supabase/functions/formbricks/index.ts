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

  let input: { action?: unknown; payload?: unknown; surveyId?: unknown; skip?: unknown };
  try {
    input = await request.json();
  } catch {
    return Response.json({ message: 'Request body must be valid JSON.' }, { status: 400, headers });
  }

  let method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  let endpoint = `${formbricksBaseUrl}/api/v1/management/surveys`;
  let body: string | undefined;
  if (input.action === 'get-environment') {
    method = 'GET';
    endpoint = `${formbricksBaseUrl}/api/v1/me`;
  } else if (input.action === 'list-responses') {
    const skip = input.skip ?? 0;
    if (typeof input.surveyId !== 'string' || !input.surveyId.trim() ||
        typeof skip !== 'number' || !Number.isSafeInteger(skip) || skip < 0) {
      return Response.json({ message: 'Invalid survey or response offset.' }, { status: 400, headers });
    }
    method = 'GET';
    const query = new URLSearchParams({ surveyId: input.surveyId.trim(), limit: '100', skip: String(skip) });
    endpoint = formbricksBaseUrl + '/api/v1/management/responses?' + query;
  } else if (input.action === 'list-surveys') {
    method = 'GET';
  } else if (input.action === 'get-survey' && typeof input.surveyId === 'string' && input.surveyId.trim()) {
    method = 'GET';
    endpoint += `/${encodeURIComponent(input.surveyId.trim())}`;
  } else if (input.action === 'delete-survey' && typeof input.surveyId === 'string' && input.surveyId.trim()) {
    method = 'DELETE';
    endpoint += '/' + encodeURIComponent(input.surveyId.trim());
  } else if (input.action === 'get-survey-link' && typeof input.surveyId === 'string' && input.surveyId.trim()) {
    method = 'GET';
    endpoint += `/${encodeURIComponent(input.surveyId.trim())}`;
  } else if (input.action === 'create-survey' && input.payload && typeof input.payload === 'object' && !Array.isArray(input.payload)) {
    method = 'POST';
    body = JSON.stringify(input.payload);
  } else if (input.action === 'update-survey' && typeof input.surveyId === 'string' && input.surveyId.trim() && input.payload && typeof input.payload === 'object' && !Array.isArray(input.payload)) {
    method = 'PUT';
    endpoint += `/${encodeURIComponent(input.surveyId.trim())}`;
    body = JSON.stringify(input.payload);
  } else if (input.action === 'publish-survey' && typeof input.surveyId === 'string' && input.surveyId.trim()) {
    method = 'PUT';
    endpoint += `/${encodeURIComponent(input.surveyId.trim())}`;
    body = JSON.stringify({ status: 'inProgress' });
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

    if (input.action === 'list-responses' && response.ok) {
      const result = JSON.parse(responseBody);
      if (!Array.isArray(result.data) || result.data.some((item: { surveyId: string }) => item.surveyId !== input.surveyId)) {
        return Response.json({ message: 'Unexpected survey responses.' }, { status: 502, headers });
      }
      const data = result.data.map(({ id, createdAt, updatedAt, finished, data }: Record<string, unknown>) =>
        ({ id, createdAt, updatedAt, finished, data }));
      return Response.json({ data, hasMore: data.length === 100 }, { headers });
    }

    if ((input.action === 'publish-survey' || input.action === 'get-survey-link') && response.ok) {
      try {
        const result = JSON.parse(responseBody) as { data?: { id?: unknown } };
        const surveyId = typeof result.data?.id === 'string' ? result.data.id : input.surveyId;
        if (typeof surveyId === 'string' && surveyId) {
          return Response.json({ ...result, publicUrl: `${formbricksBaseUrl}/s/${encodeURIComponent(surveyId)}` }, {
            status: response.status,
            headers,
          });
        }
      } catch {
        // Return the original response if Formbricks sends a non-JSON success body.
      }
    }

    if (input.action === 'delete-survey' && response.ok) {
      return Response.json({ success: true }, { headers });
    }

    return new Response(responseBody, {
      status: response.status,
      headers: { ...headers, 'content-type': response.headers.get('content-type') ?? 'application/json' },
    });
  } catch {
    return Response.json({ message: 'Could not reach Formbricks. Please try again.' }, { status: 502, headers });
  }
});

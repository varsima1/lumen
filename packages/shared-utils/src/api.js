/** HTTP client shared by the browser and the server renderer. */
// The development server proxies /api; in production the site and its API share an origin.
const BASE_URL = '/api/v1';

export class ApiError extends Error {
  constructor(status, { code = 'network_error', fields, details } = {}) {
    super(code);
    Object.assign(this, { name: 'ApiError', status, code, fields, details });
  }
}

export function toQuery(params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '' && value !== false)
      search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

/** Default transport: `fetch` with cookies. Resolves to `{ status, body }`. */
export function createFetchTransport({ baseUrl = BASE_URL, getCsrfToken = () => null } = {}) {
  return async (url, { method = 'GET', body, signal } = {}) => {
    const isForm = body instanceof FormData;
    const csrfToken = method === 'GET' ? null : getCsrfToken();
    let response;
    try {
      response = await fetch(`${baseUrl}${url}`, {
        method,
        signal,
        credentials: 'include',
        headers: {
          ...(body && !isForm && { 'content-type': 'application/json' }),
          ...(csrfToken && { 'x-csrf-token': csrfToken }),
        },
        body: isForm ? body : body && JSON.stringify(body),
      });
    } catch (error) {
      if (error.name === 'AbortError') throw error;
      throw new ApiError(0);
    }
    if (response.status === 204) return { status: 204, body: null };
    return { status: response.status, body: await response.json().catch(() => ({})) };
  };
}

/** `transport(url, { method, body, signal })` resolves to `{ status, body }`. One instance per request on a server. */
export function createApi(transport) {
  async function request(path, { params, ...options } = {}) {
    const { status, body } = await transport(`${path}${toQuery(params)}`, options);
    if (status >= 400) throw new ApiError(status, body?.error ?? { code: 'internal_error' });
    return body;
  }
  const send = (method) => (path, body, options) =>
    request(path, { method, body, ...options }).then((payload) => payload?.data ?? null);
  const post = send('POST');
  return {
    /** Full payload including `meta`. */
    list: (path, params, options) => request(path, { params, ...options }),
    get: (path, params, options) => request(path, { params, ...options }).then((payload) => payload.data),
    post: (path, body, options) => post(path, body ?? {}, options),
    patch: send('PATCH'),
    put: send('PUT'),
    remove: (path, params) => request(path, { method: 'DELETE', params }),
    raw: request,
  };
}

let serverTransport = null;
let clientTransport = null;
let csrfToken = null;

/** The server renderer supplies its own transport to the shared `api` instance. */
export const setServerFetch = (transport) => {
  serverTransport = transport;
};
/** Optional transport for a standalone frontend preview; normal builds keep using fetch. */
export const setClientFetch = (transport) => {
  clientTransport = transport;
};
export const setCsrfToken = (token) => {
  csrfToken = token;
};

const browserTransport = createFetchTransport({ getCsrfToken: () => csrfToken });
export const api = createApi((url, options) =>
  serverTransport ? serverTransport(url) : (clientTransport ?? browserTransport)(url, options),
);

export const downloadUrl = (path, params) => `${BASE_URL}${path}${toQuery(params)}`;

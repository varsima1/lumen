/** Preserve Express SSR, sessions and API methods through Vercel's reverse proxy. */
export function deploymentConfig({ LUMEN_BACKEND_ORIGIN, LUMEN_APP = 'public', VERCEL_URL } = {}) {
  if (!['public', 'admin'].includes(LUMEN_APP)) throw new Error('LUMEN_APP must be public or admin');
  let backend;
  try {
    backend = new URL(LUMEN_BACKEND_ORIGIN);
  } catch {
    throw new Error('LUMEN_BACKEND_ORIGIN must be the HTTPS origin of the persistent Express backend');
  }
  if (backend.protocol !== 'https:' || backend.username || backend.password ||
      backend.pathname !== '/' || backend.search || backend.hash ||
      ['localhost', '127.0.0.1', '[::1]'].includes(backend.hostname) ||
      backend.host === VERCEL_URL) {
    throw new Error('LUMEN_BACKEND_ORIGIN must be a separate HTTPS origin without credentials or a path');
  }
  return {
    version: 3,
    // HTML must reach Express, which supplies SSR and a matching CSP nonce.
    // Proxy assets too: a backend rollout must not mix two different build manifests.
    routes: [{ src: '/(.*)', dest: `${backend.origin}/$1` }],
  };
}

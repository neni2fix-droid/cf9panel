export const BASE_HEADERS = {
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
};
export function json(body, status = 200, headers = {}) {
  return Response.json(body, { status, headers: { ...BASE_HEADERS, ...headers } });
}
export function text(body, status = 200, headers = {}) {
  return new Response(body, { status, headers: { ...BASE_HEADERS, ...headers } });
}

// Websites allowed to send analytics (each zone and its subdomains).
export const SITES = ['nenifix.com', 'joecarlgroup.com', 'nicksonfix.com', 'pejojay.com', 'themayorshipping.com'];
export function allowed(host) {
  return typeof host === 'string' && host.length <= 253 && SITES.some(s => host === s || host.endsWith('.' + s));
}

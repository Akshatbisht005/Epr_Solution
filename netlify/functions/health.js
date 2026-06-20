/**
 * EPR Solution — Netlify Function: health.js
 * Simple health check — used by the wake-up ping on page load.
 */
exports.handler = async () => {
  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'ok', service: 'EPR Solution API (Netlify Functions)', timestamp: new Date().toISOString() }),
  };
};

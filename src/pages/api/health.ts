import type { APIRoute } from 'astro';

export const GET: APIRoute = () => {
  return new Response(
    JSON.stringify({ status: 'ok', service: 'Download Yt Video' }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};

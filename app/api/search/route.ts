import { source } from '@/lib/source';
import { createFromSource } from 'fumadocs-core/search/server';
import { isPublicDoc } from '@/lib/access';
import { hasAccess } from '@/lib/access-server';

const search = createFromSource(source);

/** Search for everyone; without the code, results are limited to the public preview. */
export async function GET(request: Request) {
  const res = await search.GET(request);
  if (await hasAccess()) return res;
  const data: unknown = await res.json();
  const results = Array.isArray(data) ? data.filter((r: { url?: string }) => typeof r.url === 'string' && isPublicDoc(r.url)) : data;
  return Response.json(results);
}

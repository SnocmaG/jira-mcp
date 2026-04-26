import type { AxiosInstance } from 'axios';
import type Bottleneck from 'bottleneck';

interface PaginatedResponse<T> {
  values?: T[];
  issues?: T[];
  startAt: number;
  maxResults: number;
  total: number;
}

export interface PaginationOptions {
  maxResults?: number;
  maxPages?: number;
}

export async function* paginate<T>(
  client: AxiosInstance,
  limiter: Bottleneck,
  url: string,
  params: Record<string, unknown> = {},
  opts: PaginationOptions = {},
): AsyncGenerator<T[], void, unknown> {
  const maxResults = opts.maxResults ?? 50;
  const maxPages = opts.maxPages ?? 20;
  let startAt = 0;
  let page = 0;

  while (page < maxPages) {
    const response = await limiter.schedule(() =>
      client.get<PaginatedResponse<T>>(url, {
        params: { ...params, startAt, maxResults },
      })
    );

    const data = response.data;
    const items = data.values ?? data.issues ?? [];

    if (items.length > 0) {
      yield items;
    }

    startAt += maxResults;
    page++;

    if (startAt >= data.total || items.length < maxResults) break;
  }
}

export async function paginateAll<T>(
  client: AxiosInstance,
  limiter: Bottleneck,
  url: string,
  params: Record<string, unknown> = {},
  opts: PaginationOptions = {},
): Promise<T[]> {
  const all: T[] = [];
  for await (const batch of paginate<T>(client, limiter, url, params, opts)) {
    all.push(...batch);
  }
  return all;
}

/* ── Cursor-based pagination (Confluence v2) ────────────────── */

interface CursorPaginatedResponse<T> {
  results: T[];
  _links?: { next?: string };
}

export async function paginateCursorAll<T>(
  client: AxiosInstance,
  limiter: Bottleneck,
  url: string,
  params: Record<string, unknown> = {},
  opts: PaginationOptions = {},
): Promise<T[]> {
  const limit = opts.maxResults ?? 25;
  const maxPages = opts.maxPages ?? 20;
  const all: T[] = [];
  let cursor: string | undefined;
  let page = 0;

  while (page < maxPages) {
    const reqParams: Record<string, unknown> = { ...params, limit };
    if (cursor) reqParams.cursor = cursor;

    const response = await limiter.schedule(() =>
      client.get<CursorPaginatedResponse<T>>(url, { params: reqParams })
    );

    const data = response.data;
    if (data.results?.length > 0) {
      all.push(...data.results);
    }

    // Confluence v2 returns _links.next with cursor param embedded
    const nextLink = data._links?.next;
    if (!nextLink || (data.results?.length ?? 0) < limit) break;

    // Extract cursor from next link query string
    const cursorMatch = nextLink.match(/[?&]cursor=([^&]+)/);
    cursor = cursorMatch ? decodeURIComponent(cursorMatch[1]) : undefined;
    if (!cursor) break;

    page++;
  }

  return all;
}

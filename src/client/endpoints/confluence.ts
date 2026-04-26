import type { AxiosInstance } from 'axios';
import type Bottleneck from 'bottleneck';
import { paginateCursorAll } from '../paginator.js';

export class ConfluenceEndpoint {
  constructor(private client: AxiosInstance, private limiter: Bottleneck) {}

  /* ── Search (v1 only — CQL) ───────────────────────────────── */

  async search(cql: string, limit = 25) {
    const res = await this.limiter.schedule(() =>
      this.client.get('/wiki/rest/api/content/search', {
        params: { cql, limit, expand: 'body.storage,version,space' },
      })
    );
    return res.data;
  }

  /* ── Pages (v2) ───────────────────────────────────────────── */

  async getPage(pageId: string, bodyFormat: 'storage' | 'atlas_doc_format' = 'storage') {
    const res = await this.limiter.schedule(() =>
      this.client.get(`/wiki/api/v2/pages/${pageId}`, {
        params: { 'body-format': bodyFormat },
      })
    );
    return res.data;
  }

  async createPage(body: {
    spaceId: string;
    title: string;
    parentId?: string;
    body: string;
    bodyFormat?: 'storage' | 'atlas_doc_format';
  }) {
    const format = body.bodyFormat ?? 'storage';
    const payload: Record<string, unknown> = {
      spaceId: body.spaceId,
      status: 'current',
      title: body.title,
      body: {
        representation: format,
        value: body.body,
      },
    };
    if (body.parentId) payload.parentId = body.parentId;

    const res = await this.limiter.schedule(() =>
      this.client.post('/wiki/api/v2/pages', payload)
    );
    return res.data;
  }

  async updatePage(pageId: string, body: {
    title: string;
    body: string;
    bodyFormat?: 'storage' | 'atlas_doc_format';
    version?: number;
  }) {
    // Auto-fetch current version if not provided
    let version = body.version;
    if (!version) {
      const current = await this.getPage(pageId);
      version = (current.version?.number ?? 0) + 1;
    }

    const format = body.bodyFormat ?? 'storage';
    const payload = {
      id: pageId,
      status: 'current',
      title: body.title,
      body: {
        representation: format,
        value: body.body,
      },
      version: { number: version, message: 'Updated via jira-mcp' },
    };

    const res = await this.limiter.schedule(() =>
      this.client.put(`/wiki/api/v2/pages/${pageId}`, payload)
    );
    return res.data;
  }

  async deletePage(pageId: string) {
    const res = await this.limiter.schedule(() =>
      this.client.delete(`/wiki/api/v2/pages/${pageId}`)
    );
    return res.data;
  }

  async getChildren(pageId: string, limit = 25) {
    return paginateCursorAll(
      this.client,
      this.limiter,
      `/wiki/api/v2/pages/${pageId}/children`,
      {},
      { maxResults: limit },
    );
  }

  /* ── Comments (v2) ────────────────────────────────────────── */

  async getFooterComments(pageId: string, limit = 25) {
    return paginateCursorAll(
      this.client,
      this.limiter,
      `/wiki/api/v2/pages/${pageId}/footer-comments`,
      { 'body-format': 'storage' },
      { maxResults: limit },
    );
  }

  async getInlineComments(pageId: string, limit = 25) {
    return paginateCursorAll(
      this.client,
      this.limiter,
      `/wiki/api/v2/pages/${pageId}/inline-comments`,
      { 'body-format': 'storage' },
      { maxResults: limit },
    );
  }

  async createFooterComment(pageId: string, body: string, bodyFormat: 'storage' | 'atlas_doc_format' = 'storage') {
    const res = await this.limiter.schedule(() =>
      this.client.post('/wiki/api/v2/footer-comments', {
        pageId,
        body: { representation: bodyFormat, value: body },
      })
    );
    return res.data;
  }

  async createInlineComment(pageId: string, body: string, inlineCommentProperties: {
    textSelection: string;
    textSelectionMatchCount?: number;
    textSelectionMatchIndex?: number;
  }, bodyFormat: 'storage' | 'atlas_doc_format' = 'storage') {
    const res = await this.limiter.schedule(() =>
      this.client.post('/wiki/api/v2/inline-comments', {
        pageId,
        body: { representation: bodyFormat, value: body },
        inlineCommentProperties,
      })
    );
    return res.data;
  }

  /* ── Spaces (v2) ──────────────────────────────────────────── */

  async getSpaces(limit = 25) {
    return paginateCursorAll(
      this.client,
      this.limiter,
      '/wiki/api/v2/spaces',
      {},
      { maxResults: limit },
    );
  }

  async getSpacePages(spaceId: string, limit = 25) {
    return paginateCursorAll(
      this.client,
      this.limiter,
      `/wiki/api/v2/spaces/${spaceId}/pages`,
      {},
      { maxResults: limit },
    );
  }

  /* ── Labels (v2 read, v1 write) ───────────────────────────── */

  async getLabels(pageId: string) {
    return paginateCursorAll(
      this.client,
      this.limiter,
      `/wiki/api/v2/pages/${pageId}/labels`,
      {},
      { maxResults: 50 },
    );
  }

  async addLabel(pageId: string, label: string) {
    const res = await this.limiter.schedule(() =>
      this.client.post(`/wiki/rest/api/content/${pageId}/label`, [
        { prefix: 'global', name: label },
      ])
    );
    return res.data;
  }

  async removeLabel(pageId: string, label: string) {
    const res = await this.limiter.schedule(() =>
      this.client.delete(`/wiki/rest/api/content/${pageId}/label/${encodeURIComponent(label)}`)
    );
    return res.data;
  }
}

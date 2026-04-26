import type { AxiosInstance } from 'axios';
import type Bottleneck from 'bottleneck';
import { paginateAll } from '../paginator.js';

export class SearchEndpoint {
  constructor(private client: AxiosInstance, private limiter: Bottleneck) {}

  async search(jql: string, fields?: string[], maxResults = 50, startAt = 0) {
    const fieldStr = (fields ?? ['summary', 'status', 'assignee', 'priority', 'issuetype', 'created', 'updated']).join(',');
    const res = await this.limiter.schedule(() =>
      this.client.get('/rest/api/3/search/jql', {
        params: { jql, fields: fieldStr, startAt, maxResults },
      })
    );
    return res.data;
  }

  async searchAll(jql: string, fields?: string[], maxPages = 10) {
    return paginateAll(
      this.client,
      this.limiter,
      '/rest/api/3/search/jql',
      {
        jql,
        fields: fields?.join(',') ?? 'summary,status,assignee,priority,issuetype,created,updated',
      },
      { maxPages },
    );
  }
}

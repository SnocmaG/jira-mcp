import type { AxiosInstance } from 'axios';
import type Bottleneck from 'bottleneck';

export class UsersEndpoint {
  constructor(private client: AxiosInstance, private limiter: Bottleneck) {}

  async search(query: string, maxResults = 50) {
    const res = await this.limiter.schedule(() =>
      this.client.get('/rest/api/3/user/search', {
        params: { query, maxResults },
      })
    );
    return res.data;
  }

  async get(accountId: string) {
    const res = await this.limiter.schedule(() =>
      this.client.get('/rest/api/3/user', {
        params: { accountId },
      })
    );
    return res.data;
  }

  async findAssignable(projectKey: string, query?: string) {
    const res = await this.limiter.schedule(() =>
      this.client.get('/rest/api/3/user/assignable/search', {
        params: { project: projectKey, query, maxResults: 50 },
      })
    );
    return res.data;
  }

  async getMyPermissions(params: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.get('/rest/api/3/mypermissions', { params })
    );
    return res.data;
  }
}

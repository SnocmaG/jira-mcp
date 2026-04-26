import type { AxiosInstance } from 'axios';
import type Bottleneck from 'bottleneck';
import { paginateAll } from '../paginator.js';

export class BoardsEndpoint {
  constructor(private client: AxiosInstance, private limiter: Bottleneck) {}

  async list(params: Record<string, unknown> = {}) {
    return paginateAll(this.client, this.limiter, '/rest/agile/1.0/board', params);
  }

  async get(boardId: number) {
    const res = await this.limiter.schedule(() =>
      this.client.get(`/rest/agile/1.0/board/${boardId}`)
    );
    return res.data;
  }

  async getSprints(boardId: number, params: Record<string, unknown> = {}) {
    return paginateAll(this.client, this.limiter, `/rest/agile/1.0/board/${boardId}/sprint`, params);
  }

  async getSprint(sprintId: number) {
    const res = await this.limiter.schedule(() =>
      this.client.get(`/rest/agile/1.0/sprint/${sprintId}`)
    );
    return res.data;
  }

  async createSprint(body: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.post('/rest/agile/1.0/sprint', body)
    );
    return res.data;
  }

  async updateSprint(sprintId: number, body: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.put(`/rest/agile/1.0/sprint/${sprintId}`, body)
    );
    return res.data;
  }

  async deleteSprint(sprintId: number) {
    const res = await this.limiter.schedule(() =>
      this.client.delete(`/rest/agile/1.0/sprint/${sprintId}`)
    );
    return res.data;
  }

  async moveToSprint(sprintId: number, issueKeys: string[]) {
    const res = await this.limiter.schedule(() =>
      this.client.post(`/rest/agile/1.0/sprint/${sprintId}/issue`, {
        issues: issueKeys,
      })
    );
    return res.data;
  }

  async moveToBacklog(issueKeys: string[]) {
    const res = await this.limiter.schedule(() =>
      this.client.post('/rest/agile/1.0/backlog/issue', {
        issues: issueKeys,
      })
    );
    return res.data;
  }

  async getConfiguration(boardId: number) {
    const res = await this.limiter.schedule(() =>
      this.client.get(`/rest/agile/1.0/board/${boardId}/configuration`)
    );
    return res.data;
  }

  async rankIssues(body: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.put('/rest/agile/1.0/issue/rank', body)
    );
    return res.data;
  }
}

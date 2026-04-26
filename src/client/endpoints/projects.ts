import type { AxiosInstance } from 'axios';
import type Bottleneck from 'bottleneck';

export class ProjectsEndpoint {
  constructor(private client: AxiosInstance, private limiter: Bottleneck) {}

  async list(params: Record<string, unknown> = {}) {
    const res = await this.limiter.schedule(() =>
      this.client.get('/rest/api/3/project/search', { params })
    );
    return res.data;
  }

  async get(projectIdOrKey: string) {
    const res = await this.limiter.schedule(() =>
      this.client.get(`/rest/api/3/project/${projectIdOrKey}`)
    );
    return res.data;
  }

  async create(body: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.post('/rest/api/3/project', body)
    );
    return res.data;
  }

  async update(projectIdOrKey: string, body: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.put(`/rest/api/3/project/${projectIdOrKey}`, body)
    );
    return res.data;
  }

  async archive(projectIdOrKey: string) {
    const res = await this.limiter.schedule(() =>
      this.client.post(`/rest/api/3/project/${projectIdOrKey}/archive`)
    );
    return res.data;
  }

  async getIssueTypes(projectIdOrKey: string) {
    const res = await this.limiter.schedule(() =>
      this.client.get(`/rest/api/3/issue/createmeta/${projectIdOrKey}/issuetypes`)
    );
    return res.data;
  }

  async getIssueTypeFields(projectIdOrKey: string, issueTypeId: string) {
    const res = await this.limiter.schedule(() =>
      this.client.get(`/rest/api/3/issue/createmeta/${projectIdOrKey}/issuetypes/${issueTypeId}`)
    );
    return res.data;
  }

  async getStatuses(projectIdOrKey: string) {
    const res = await this.limiter.schedule(() =>
      this.client.get(`/rest/api/3/project/${projectIdOrKey}/statuses`)
    );
    return res.data;
  }

  async getComponents(projectIdOrKey: string) {
    const res = await this.limiter.schedule(() =>
      this.client.get(`/rest/api/3/project/${projectIdOrKey}/components`)
    );
    return res.data;
  }

  async getVersions(projectIdOrKey: string) {
    const res = await this.limiter.schedule(() =>
      this.client.get(`/rest/api/3/project/${projectIdOrKey}/versions`)
    );
    return res.data;
  }

  async getPriorities() {
    const res = await this.limiter.schedule(() =>
      this.client.get('/rest/api/3/priority')
    );
    return res.data;
  }

  async createComponent(body: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.post('/rest/api/3/component', body)
    );
    return res.data;
  }

  async updateComponent(componentId: string, body: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.put(`/rest/api/3/component/${componentId}`, body)
    );
    return res.data;
  }

  async deleteComponent(componentId: string) {
    const res = await this.limiter.schedule(() =>
      this.client.delete(`/rest/api/3/component/${componentId}`)
    );
    return res.data;
  }

  async createVersion(body: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.post('/rest/api/3/version', body)
    );
    return res.data;
  }

  async updateVersion(versionId: string, body: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.put(`/rest/api/3/version/${versionId}`, body)
    );
    return res.data;
  }

  async deleteVersion(versionId: string) {
    const res = await this.limiter.schedule(() =>
      this.client.delete(`/rest/api/3/version/${versionId}`)
    );
    return res.data;
  }
}

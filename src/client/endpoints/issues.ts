import type { AxiosInstance } from 'axios';
import type Bottleneck from 'bottleneck';

export class IssuesEndpoint {
  constructor(private client: AxiosInstance, private limiter: Bottleneck) {}

  async get(issueIdOrKey: string, params: Record<string, unknown> = {}) {
    const res = await this.limiter.schedule(() =>
      this.client.get(`/rest/api/3/issue/${issueIdOrKey}`, { params })
    );
    return res.data;
  }

  async create(body: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.post('/rest/api/3/issue', body)
    );
    return res.data;
  }

  async update(issueIdOrKey: string, body: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.put(`/rest/api/3/issue/${issueIdOrKey}`, body)
    );
    return res.data;
  }

  async delete(issueIdOrKey: string, deleteSubtasks = false) {
    const res = await this.limiter.schedule(() =>
      this.client.delete(`/rest/api/3/issue/${issueIdOrKey}`, {
        params: { deleteSubtasks },
      })
    );
    return res.data;
  }

  async getTransitions(issueIdOrKey: string) {
    const res = await this.limiter.schedule(() =>
      this.client.get(`/rest/api/3/issue/${issueIdOrKey}/transitions`)
    );
    return res.data.transitions;
  }

  async doTransition(issueIdOrKey: string, transitionId: string) {
    const res = await this.limiter.schedule(() =>
      this.client.post(`/rest/api/3/issue/${issueIdOrKey}/transitions`, {
        transition: { id: transitionId },
      })
    );
    return res.data;
  }

  async addComment(issueIdOrKey: string, body: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.post(`/rest/api/3/issue/${issueIdOrKey}/comment`, body)
    );
    return res.data;
  }

  async link(body: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.post('/rest/api/3/issueLink', body)
    );
    return res.data;
  }

  async addAttachment(issueIdOrKey: string, filename: string, content: Buffer) {
    const boundary = `----MCPBoundary${Date.now()}`;
    const crlf = '\r\n';
    const parts = [
      `--${boundary}${crlf}`,
      `Content-Disposition: form-data; name="file"; filename="${filename}"${crlf}`,
      `Content-Type: application/octet-stream${crlf}${crlf}`,
    ];
    const header = Buffer.from(parts.join(''));
    const footer = Buffer.from(`${crlf}--${boundary}--${crlf}`);
    const body = Buffer.concat([header, content, footer]);

    const res = await this.limiter.schedule(() =>
      this.client.post(
        `/rest/api/3/issue/${issueIdOrKey}/attachments`,
        body,
        {
          headers: {
            'Content-Type': `multipart/form-data; boundary=${boundary}`,
            'X-Atlassian-Token': 'no-check',
          },
        }
      )
    );
    return res.data;
  }

  async getWatchers(issueIdOrKey: string) {
    const res = await this.limiter.schedule(() =>
      this.client.get(`/rest/api/3/issue/${issueIdOrKey}/watchers`)
    );
    return res.data;
  }

  async addWatcher(issueIdOrKey: string, accountId: string) {
    const res = await this.limiter.schedule(() =>
      this.client.post(`/rest/api/3/issue/${issueIdOrKey}/watchers`, JSON.stringify(accountId))
    );
    return res.data;
  }

  async removeWatcher(issueIdOrKey: string, accountId: string) {
    const res = await this.limiter.schedule(() =>
      this.client.delete(`/rest/api/3/issue/${issueIdOrKey}/watchers`, {
        params: { accountId },
      })
    );
    return res.data;
  }

  async getWorklogs(issueIdOrKey: string) {
    const res = await this.limiter.schedule(() =>
      this.client.get(`/rest/api/3/issue/${issueIdOrKey}/worklog`)
    );
    return res.data;
  }

  async addWorklog(issueIdOrKey: string, body: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.post(`/rest/api/3/issue/${issueIdOrKey}/worklog`, body)
    );
    return res.data;
  }

  async updateWorklog(issueIdOrKey: string, worklogId: string, body: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.put(`/rest/api/3/issue/${issueIdOrKey}/worklog/${worklogId}`, body)
    );
    return res.data;
  }

  async deleteWorklog(issueIdOrKey: string, worklogId: string) {
    const res = await this.limiter.schedule(() =>
      this.client.delete(`/rest/api/3/issue/${issueIdOrKey}/worklog/${worklogId}`)
    );
    return res.data;
  }

  async getRemoteLinks(issueIdOrKey: string) {
    const res = await this.limiter.schedule(() =>
      this.client.get(`/rest/api/3/issue/${issueIdOrKey}/remotelink`)
    );
    return res.data;
  }

  async addRemoteLink(issueIdOrKey: string, body: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.post(`/rest/api/3/issue/${issueIdOrKey}/remotelink`, body)
    );
    return res.data;
  }

  async removeRemoteLink(issueIdOrKey: string, remoteLinkId: string) {
    const res = await this.limiter.schedule(() =>
      this.client.delete(`/rest/api/3/issue/${issueIdOrKey}/remotelink/${remoteLinkId}`)
    );
    return res.data;
  }

  async bulkEdit(issueUpdates: Array<{ issueIdOrKey: string; fields: Record<string, unknown> }>) {
    // Jira doesn't have a true bulk edit endpoint; we do parallel individual updates
    return Promise.all(
      issueUpdates.map(({ issueIdOrKey, fields }) =>
        this.update(issueIdOrKey, { fields })
      )
    );
  }
}

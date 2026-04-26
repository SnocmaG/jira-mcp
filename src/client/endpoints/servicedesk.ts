import type { AxiosInstance } from 'axios';
import type Bottleneck from 'bottleneck';
import { paginateAll } from '../paginator.js';

export class ServiceDeskEndpoint {
  constructor(private client: AxiosInstance, private limiter: Bottleneck) {}

  async list() {
    return paginateAll(this.client, this.limiter, '/rest/servicedeskapi/servicedesk');
  }

  async get(serviceDeskId: number) {
    const res = await this.limiter.schedule(() =>
      this.client.get(`/rest/servicedeskapi/servicedesk/${serviceDeskId}`)
    );
    return res.data;
  }

  async createRequest(serviceDeskId: number, body: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.post(`/rest/servicedeskapi/servicedesk/${serviceDeskId}/request`, body)
    );
    return res.data;
  }

  async getRequest(issueIdOrKey: string) {
    const res = await this.limiter.schedule(() =>
      this.client.get(`/rest/servicedeskapi/request/${issueIdOrKey}`)
    );
    return res.data;
  }

  async listRequests(serviceDeskId: number, params: Record<string, unknown> = {}) {
    return paginateAll(
      this.client, this.limiter,
      `/rest/servicedeskapi/servicedesk/${serviceDeskId}/queue`,
      params,
    );
  }

  async addRequestComment(issueIdOrKey: string, body: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.post(`/rest/servicedeskapi/request/${issueIdOrKey}/comment`, body)
    );
    return res.data;
  }

  async transitionRequest(issueIdOrKey: string, transitionId: string) {
    const res = await this.limiter.schedule(() =>
      this.client.post(`/rest/servicedeskapi/request/${issueIdOrKey}/transition`, {
        id: transitionId,
      })
    );
    return res.data;
  }

  async getSla(issueIdOrKey: string) {
    const res = await this.limiter.schedule(() =>
      this.client.get(`/rest/servicedeskapi/request/${issueIdOrKey}/sla`)
    );
    return res.data;
  }

  private static readonly experimentalHeaders = { 'X-ExperimentalApi': 'opt-in' };

  async getCustomers(serviceDeskId: number) {
    const res = await this.limiter.schedule(() =>
      this.client.get(`/rest/servicedeskapi/servicedesk/${serviceDeskId}/customer`, {
        headers: ServiceDeskEndpoint.experimentalHeaders,
      })
    );
    return res.data;
  }

  async addCustomer(serviceDeskId: number, accountIds: string[]) {
    const res = await this.limiter.schedule(() =>
      this.client.post(`/rest/servicedeskapi/servicedesk/${serviceDeskId}/customer`, {
        accountIds,
      }, {
        headers: ServiceDeskEndpoint.experimentalHeaders,
      })
    );
    return res.data;
  }

  async removeCustomer(serviceDeskId: number, accountId: string) {
    const res = await this.limiter.schedule(() =>
      this.client.delete(`/rest/servicedeskapi/servicedesk/${serviceDeskId}/customer`, {
        data: { accountIds: [accountId] },
        headers: ServiceDeskEndpoint.experimentalHeaders,
      })
    );
    return res.data;
  }
}

import type { AxiosInstance } from 'axios';
import type Bottleneck from 'bottleneck';

export class FieldsEndpoint {
  constructor(private client: AxiosInstance, private limiter: Bottleneck) {}

  async list() {
    const res = await this.limiter.schedule(() =>
      this.client.get('/rest/api/3/field')
    );
    return res.data as Array<{
      id: string;
      name: string;
      custom: boolean;
      schema?: { type: string; custom?: string };
    }>;
  }
}

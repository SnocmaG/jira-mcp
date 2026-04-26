import type { AxiosInstance } from 'axios';
import type Bottleneck from 'bottleneck';
import type { JiraConfig } from '../config/schema.js';
import { createHttpClient, createLimiter } from './http.js';
import { IssuesEndpoint } from './endpoints/issues.js';
import { SearchEndpoint } from './endpoints/search.js';
import { ProjectsEndpoint } from './endpoints/projects.js';
import { BoardsEndpoint } from './endpoints/boards.js';
import { ServiceDeskEndpoint } from './endpoints/servicedesk.js';
import { UsersEndpoint } from './endpoints/users.js';
import { FieldsEndpoint } from './endpoints/fields.js';
import { ConfluenceEndpoint } from './endpoints/confluence.js';

export class JiraClient {
  public readonly http: AxiosInstance;
  public readonly limiter: Bottleneck;
  public readonly issues: IssuesEndpoint;
  public readonly search: SearchEndpoint;
  public readonly projects: ProjectsEndpoint;
  public readonly boards: BoardsEndpoint;
  public readonly serviceDesk: ServiceDeskEndpoint;
  public readonly users: UsersEndpoint;
  public readonly fields: FieldsEndpoint;
  public readonly confluence: ConfluenceEndpoint;

  constructor(config: JiraConfig) {
    this.http = createHttpClient(config);
    this.limiter = createLimiter();
    this.issues = new IssuesEndpoint(this.http, this.limiter);
    this.search = new SearchEndpoint(this.http, this.limiter);
    this.projects = new ProjectsEndpoint(this.http, this.limiter);
    this.boards = new BoardsEndpoint(this.http, this.limiter);
    this.serviceDesk = new ServiceDeskEndpoint(this.http, this.limiter);
    this.users = new UsersEndpoint(this.http, this.limiter);
    this.fields = new FieldsEndpoint(this.http, this.limiter);
    this.confluence = new ConfluenceEndpoint(this.http, this.limiter);
  }
}

// Filters endpoint for filter CRUD
export class FiltersEndpoint {
  constructor(private client: AxiosInstance, private limiter: Bottleneck) {}

  async list(params: Record<string, unknown> = {}) {
    const res = await this.limiter.schedule(() =>
      this.client.get('/rest/api/3/filter/search', { params })
    );
    return res.data;
  }

  async get(filterId: number) {
    const res = await this.limiter.schedule(() =>
      this.client.get(`/rest/api/3/filter/${filterId}`)
    );
    return res.data;
  }

  async create(body: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.post('/rest/api/3/filter', body)
    );
    return res.data;
  }

  async update(filterId: number, body: Record<string, unknown>) {
    const res = await this.limiter.schedule(() =>
      this.client.put(`/rest/api/3/filter/${filterId}`, body)
    );
    return res.data;
  }

  async delete(filterId: number) {
    const res = await this.limiter.schedule(() =>
      this.client.delete(`/rest/api/3/filter/${filterId}`)
    );
    return res.data;
  }

  async getDashboards(params: Record<string, unknown> = {}) {
    const res = await this.limiter.schedule(() =>
      this.client.get('/rest/api/3/dashboard', { params })
    );
    return res.data;
  }
}

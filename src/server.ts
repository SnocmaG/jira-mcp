import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { AppConfig } from './config/schema.js';
import { JiraClient, FiltersEndpoint } from './client/index.js';
import { MetadataCache } from './cache/index.js';
import { FieldResolver } from './fields/index.js';
import { PolicyEngine } from './policy/index.js';
import { AuditLogger } from './audit/index.js';
import { ConfirmationStore } from './policy/confirmation.js';
import { registerIssueTools } from './tools/handlers/issues.js';
import { registerAgileTools } from './tools/handlers/agile.js';
import { registerJsmTools } from './tools/handlers/jsm.js';
import { registerProjectTools } from './tools/handlers/projects.js';
import { registerUserTools } from './tools/handlers/users.js';
import { registerBulkTools } from './tools/handlers/bulk.js';
import { registerFilterTools } from './tools/handlers/filters.js';
import { registerSystemTools } from './tools/handlers/system.js';
import { registerConfluenceTools } from './tools/handlers/confluence.js';
import { registerPlatformTools } from './tools/handlers/platform.js';
import { logger } from './utils/logger.js';

export interface ServerContext {
  client: JiraClient;
  filters: FiltersEndpoint;
  cache: MetadataCache;
  fieldResolver: FieldResolver;
  policy: PolicyEngine;
  audit: AuditLogger;
  confirmations: ConfirmationStore;
  config: AppConfig;
}

export function createServer(config: AppConfig): McpServer {
  const server = new McpServer({
    name: 'jira-mcp',
    version: '1.0.0',
  });

  const client = new JiraClient(config.jira);
  const filters = new FiltersEndpoint(client.http, client.limiter);
  const cache = new MetadataCache(config.cache);
  const fieldResolver = new FieldResolver(client, cache);
  const policy = new PolicyEngine(config.guardrails);
  const audit = new AuditLogger(config.audit);
  const confirmations = new ConfirmationStore();

  const ctx: ServerContext = { client, filters, cache, fieldResolver, policy, audit, confirmations, config };

  registerIssueTools(server, ctx);
  registerAgileTools(server, ctx);
  registerJsmTools(server, ctx);
  registerProjectTools(server, ctx);
  registerUserTools(server, ctx);
  registerBulkTools(server, ctx);
  registerFilterTools(server, ctx);
  registerSystemTools(server, ctx);
  registerConfluenceTools(server, ctx);
  registerPlatformTools(server, ctx);

  if (config.cache.warmupOnStart) {
    fieldResolver.warmup().catch(err =>
      logger.warn('Field cache warmup failed', { error: String(err) })
    );
  }

  return server;
}

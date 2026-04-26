import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ServerContext } from '../../server.js';
import { registerTool } from '../registry.js';
import * as defs from '../definitions/jsm.js';

export function registerJsmTools(server: McpServer, ctx: ServerContext): void {
  // jsm_service_desk_get
  registerTool(server, ctx, {
    name: 'jsm_service_desk_get',
    description: 'List JSM service desks or get one by ID.',
    schema: defs.jsmServiceDeskGetSchema,
    handler: async (args) => {
      if (args.serviceDeskId) {
        return ctx.client.serviceDesk.get(args.serviceDeskId);
      }
      return ctx.client.serviceDesk.list();
    },
  });

  // jsm_request_manage
  registerTool(server, ctx, {
    name: 'jsm_request_manage',
    description: 'Create, get, list, comment on, or transition JSM requests.',
    schema: defs.jsmRequestManageSchema,
    handler: async (args) => {
      switch (args.action) {
        case 'create': {
          if (!args.serviceDeskId) throw new Error('serviceDeskId required for create');
          const body: Record<string, unknown> = {
            serviceDeskId: String(args.serviceDeskId),
          };
          if (args.requestTypeId) body.requestTypeId = String(args.requestTypeId);
          if (args.summary) body.requestFieldValues = { summary: args.summary, description: args.description };
          if (args.raiseOnBehalfOf) body.raiseOnBehalfOf = args.raiseOnBehalfOf;
          return ctx.client.serviceDesk.createRequest(args.serviceDeskId, body);
        }
        case 'get':
          if (!args.issueKey) throw new Error('issueKey required for get');
          return ctx.client.serviceDesk.getRequest(args.issueKey);
        case 'list':
          if (!args.serviceDeskId) throw new Error('serviceDeskId required for list');
          return ctx.client.serviceDesk.listRequests(args.serviceDeskId);
        case 'comment':
          if (!args.issueKey) throw new Error('issueKey required for comment');
          return ctx.client.serviceDesk.addRequestComment(args.issueKey, {
            body: args.commentBody ?? '',
            public: args.isPublic ?? true,
          });
        case 'transition':
          if (!args.issueKey || !args.transitionId) throw new Error('issueKey and transitionId required');
          return ctx.client.serviceDesk.transitionRequest(args.issueKey, args.transitionId);
      }
    },
  });

  // jsm_sla_get
  registerTool(server, ctx, {
    name: 'jsm_sla_get',
    description: 'Get SLA information for a JSM request.',
    schema: defs.jsmSlaGetSchema,
    handler: async (args) => {
      return ctx.client.serviceDesk.getSla(args.issueKey);
    },
  });

  // jsm_customer_manage
  registerTool(server, ctx, {
    name: 'jsm_customer_manage',
    description: 'List, add, or remove customers from a JSM service desk.',
    schema: defs.jsmCustomerManageSchema,
    handler: async (args) => {
      switch (args.action) {
        case 'list':
          return ctx.client.serviceDesk.getCustomers(args.serviceDeskId);
        case 'add':
          if (!args.accountIds?.length) throw new Error('accountIds required for add');
          return ctx.client.serviceDesk.addCustomer(args.serviceDeskId, args.accountIds);
        case 'remove':
          if (!args.accountId) throw new Error('accountId required for remove');
          await ctx.client.serviceDesk.removeCustomer(args.serviceDeskId, args.accountId);
          return { success: true, action: 'removed', accountId: args.accountId };
      }
    },
  });
}

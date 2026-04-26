import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ServerContext } from '../../server.js';
import { registerTool } from '../registry.js';
import * as defs from '../definitions/filters.js';

export function registerFilterTools(server: McpServer, ctx: ServerContext): void {
  // filter_manage
  registerTool(server, ctx, {
    name: 'filter_manage',
    description: 'List, get, create, update, or delete Jira saved filters.',
    schema: defs.filterManageSchema,
    handler: async (args) => {
      switch (args.action) {
        case 'list':
          return ctx.filters.list();
        case 'get':
          if (!args.filterId) throw new Error('filterId required for get');
          return ctx.filters.get(args.filterId);
        case 'create': {
          if (!args.name || !args.jql) throw new Error('name and jql required for create');
          const body: Record<string, unknown> = { name: args.name, jql: args.jql };
          if (args.description) body.description = args.description;
          if (args.favourite !== undefined) body.favourite = args.favourite;
          return ctx.filters.create(body);
        }
        case 'update': {
          if (!args.filterId) throw new Error('filterId required for update');
          const body: Record<string, unknown> = {};
          if (args.name) body.name = args.name;
          if (args.jql) body.jql = args.jql;
          if (args.description) body.description = args.description;
          if (args.favourite !== undefined) body.favourite = args.favourite;
          return ctx.filters.update(args.filterId, body);
        }
        case 'delete':
          if (!args.filterId) throw new Error('filterId required for delete');
          await ctx.filters.delete(args.filterId);
          return { success: true, deleted: args.filterId };
      }
    },
  });

  // dashboard_get
  registerTool(server, ctx, {
    name: 'dashboard_get',
    description: 'List Jira dashboards or get one by ID.',
    schema: defs.dashboardGetSchema,
    handler: async (args) => {
      if (args.dashboardId) {
        return ctx.filters.getDashboards({ id: args.dashboardId });
      }
      return ctx.filters.getDashboards();
    },
  });
}

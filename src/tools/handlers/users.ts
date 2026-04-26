import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ServerContext } from '../../server.js';
import { registerTool } from '../registry.js';
import * as defs from '../definitions/users.js';

export function registerUserTools(server: McpServer, ctx: ServerContext): void {
  // user_find
  registerTool(server, ctx, {
    name: 'user_find',
    description: 'Search for Jira users by name/email or get by account ID.',
    schema: defs.userFindSchema,
    handler: async (args) => {
      if (args.accountId) {
        return ctx.client.users.get(args.accountId);
      }
      if (args.query) {
        return ctx.client.users.search(args.query);
      }
      throw new Error('Provide either query or accountId');
    },
  });

  // permission_check
  registerTool(server, ctx, {
    name: 'permission_check',
    description: 'Check current user permissions for a project or issue.',
    schema: defs.permissionCheckSchema,
    handler: async (args) => {
      const params: Record<string, unknown> = {
        permissions: args.permissions.join(','),
      };
      if (args.projectKey) params.projectKey = args.projectKey;
      if (args.issueKey) params.issueKey = args.issueKey;
      return ctx.client.users.getMyPermissions(params);
    },
  });
}

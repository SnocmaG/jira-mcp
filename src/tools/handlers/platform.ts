import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ServerContext } from '../../server.js';
import { registerTool } from '../registry.js';
import * as defs from '../definitions/platform.js';

export function registerPlatformTools(server: McpServer, ctx: ServerContext): void {
  // myself
  registerTool(server, ctx, {
    name: 'myself',
    description: 'Get the currently authenticated Jira user. Returns display name, email, account ID, and other profile details.',
    schema: defs.myselfSchema,
    handler: async (args) => {
      const params: Record<string, unknown> = {};
      if (args.expand) params.expand = args.expand.join(',');

      const res = await ctx.client.limiter.schedule(() =>
        ctx.client.http.get('/rest/api/3/myself', { params })
      );
      return res.data;
    },
  });

  // server_info
  registerTool(server, ctx, {
    name: 'server_info',
    description: 'Get Jira server/instance information including version, deployment type, and base URL.',
    schema: defs.serverInfoSchema,
    handler: async () => {
      const res = await ctx.client.limiter.schedule(() =>
        ctx.client.http.get('/rest/api/3/serverInfo')
      );
      return res.data;
    },
  });
}

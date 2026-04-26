import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ServerContext } from '../../server.js';
import { registerTool } from '../registry.js';
import * as defs from '../definitions/agile.js';

export function registerAgileTools(server: McpServer, ctx: ServerContext): void {
  // board_get
  registerTool(server, ctx, {
    name: 'board_get',
    description: 'List Jira boards or get a specific board by ID.',
    schema: defs.boardGetSchema,
    handler: async (args) => {
      if (args.boardId) {
        return ctx.client.boards.get(args.boardId);
      }
      const params: Record<string, unknown> = {};
      if (args.projectKeyOrId) params.projectKeyOrId = args.projectKeyOrId;
      if (args.type) params.type = args.type;
      return ctx.client.boards.list(params);
    },
  });

  // sprint_manage
  registerTool(server, ctx, {
    name: 'sprint_manage',
    description: 'List, get, create, update, start, close, or delete sprints.',
    schema: defs.sprintManageSchema,
    handler: async (args) => {
      switch (args.action) {
        case 'list': {
          if (!args.boardId) throw new Error('boardId required for list');
          const params: Record<string, unknown> = {};
          if (args.state) params.state = args.state;
          return ctx.client.boards.getSprints(args.boardId, params);
        }
        case 'get':
          if (!args.sprintId) throw new Error('sprintId required for get');
          return ctx.client.boards.getSprint(args.sprintId);
        case 'create': {
          if (!args.boardId) throw new Error('boardId required for create');
          const body: Record<string, unknown> = {
            originBoardId: args.boardId,
          };
          if (args.name) body.name = args.name;
          if (args.goal) body.goal = args.goal;
          if (args.startDate) body.startDate = args.startDate;
          if (args.endDate) body.endDate = args.endDate;
          return ctx.client.boards.createSprint(body);
        }
        case 'update': {
          if (!args.sprintId) throw new Error('sprintId required for update');
          const current = await ctx.client.boards.getSprint(args.sprintId);
          const body: Record<string, unknown> = { state: current.state };
          if (args.name) body.name = args.name;
          if (args.goal !== undefined) body.goal = args.goal;
          if (args.startDate) body.startDate = args.startDate;
          if (args.endDate) body.endDate = args.endDate;
          return ctx.client.boards.updateSprint(args.sprintId, body);
        }
        case 'start': {
          if (!args.sprintId) throw new Error('sprintId required for start');
          const currentStart = await ctx.client.boards.getSprint(args.sprintId);
          const body: Record<string, unknown> = { state: 'active', name: currentStart.name };
          if (args.startDate) body.startDate = args.startDate;
          if (args.endDate) body.endDate = args.endDate;
          return ctx.client.boards.updateSprint(args.sprintId, body);
        }
        case 'close': {
          if (!args.sprintId) throw new Error('sprintId required for close');
          const currentClose = await ctx.client.boards.getSprint(args.sprintId);
          const closeBody: Record<string, unknown> = { state: 'closed', name: currentClose.name };
          if (currentClose.startDate) closeBody.startDate = currentClose.startDate;
          if (currentClose.endDate) closeBody.endDate = currentClose.endDate;
          return ctx.client.boards.updateSprint(args.sprintId, closeBody);
        }
        case 'delete':
          if (!args.sprintId) throw new Error('sprintId required for delete');
          await ctx.client.boards.deleteSprint(args.sprintId);
          return { success: true, deleted: args.sprintId };
      }
    },
  });

  // backlog_manage
  registerTool(server, ctx, {
    name: 'backlog_manage',
    description: 'Move issues to backlog, sprint, or rank them.',
    schema: defs.backlogManageSchema,
    handler: async (args) => {
      switch (args.action) {
        case 'move_to_backlog':
          await ctx.client.boards.moveToBacklog(args.issueKeys);
          return { success: true, action: 'moved_to_backlog', issues: args.issueKeys };
        case 'move_to_sprint':
          if (!args.sprintId) throw new Error('sprintId required for move_to_sprint');
          await ctx.client.boards.moveToSprint(args.sprintId, args.issueKeys);
          return { success: true, action: 'moved_to_sprint', sprintId: args.sprintId, issues: args.issueKeys };
        case 'rank': {
          const body: Record<string, unknown> = { issues: args.issueKeys };
          if (args.rankBeforeIssue) body.rankBeforeIssue = args.rankBeforeIssue;
          if (args.rankAfterIssue) body.rankAfterIssue = args.rankAfterIssue;
          await ctx.client.boards.rankIssues(body);
          return { success: true, action: 'ranked', issues: args.issueKeys };
        }
      }
    },
  });
}

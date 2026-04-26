import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ServerContext } from '../../server.js';
import { registerTool } from '../registry.js';
import { PolicyError } from '../../errors/index.js';
import * as defs from '../definitions/projects.js';

export function registerProjectTools(server: McpServer, ctx: ServerContext): void {
  // project_get
  registerTool(server, ctx, {
    name: 'project_get',
    description: 'List all Jira projects or get a specific project by key.',
    schema: defs.projectGetSchema,
    handler: async (args) => {
      if (args.projectKey) {
        return ctx.client.projects.get(args.projectKey);
      }
      return ctx.client.projects.list();
    },
  });

  // project_manage
  registerTool(server, ctx, {
    name: 'project_manage',
    description: 'Create, update, or archive a project. Delete is permanently blocked — use archive instead.',
    schema: defs.projectManageSchema,
    handler: async (args) => {
      switch (args.action) {
        case 'create': {
          if (!args.key || !args.name) throw new Error('key and name required for create');
          const body: Record<string, unknown> = {
            key: args.key,
            name: args.name,
            projectTypeKey: args.projectTypeKey ?? 'software',
          };
          if (args.leadAccountId) body.leadAccountId = args.leadAccountId;
          if (args.description) body.description = args.description;
          if (args.assigneeType) body.assigneeType = args.assigneeType;
          return ctx.client.projects.create(body);
        }
        case 'update': {
          if (!args.key) throw new Error('key required for update');
          const body: Record<string, unknown> = {};
          if (args.name) body.name = args.name;
          if (args.leadAccountId) body.leadAccountId = args.leadAccountId;
          if (args.description) body.description = args.description;
          if (args.assigneeType) body.assigneeType = args.assigneeType;
          return ctx.client.projects.update(args.key, body);
        }
        case 'archive':
          if (!args.key) throw new Error('key required for archive');
          await ctx.client.projects.archive(args.key);
          return { success: true, action: 'archived', project: args.key };
        default:
          throw new PolicyError('delete_project is permanently blocked. Use archive instead.');
      }
    },
  });

  // project_get_metadata
  registerTool(server, ctx, {
    name: 'project_get_metadata',
    description: 'Get project metadata: issue types, statuses, priorities, components, versions, fields, or transitions.',
    schema: defs.projectGetMetadataSchema,
    handler: async (args) => {
      switch (args.resource) {
        case 'issue_types':
          return ctx.client.projects.getIssueTypes(args.projectKey);
        case 'statuses':
          return ctx.client.projects.getStatuses(args.projectKey);
        case 'priorities':
          return ctx.client.projects.getPriorities();
        case 'components':
          return ctx.client.projects.getComponents(args.projectKey);
        case 'versions':
          return ctx.client.projects.getVersions(args.projectKey);
        case 'fields': {
          if (!args.issueTypeId) throw new Error('issueTypeId required for fields resource');
          return ctx.client.projects.getIssueTypeFields(args.projectKey, args.issueTypeId);
        }
        case 'transitions': {
          if (!args.issueTypeId) throw new Error('issueTypeId required — provide an existing issue key instead');
          // Transitions are per-issue, not per-project. Use issueTypeId as issue key here.
          return ctx.client.issues.getTransitions(args.issueTypeId);
        }
      }
    },
  });

  // component_version_manage
  registerTool(server, ctx, {
    name: 'component_version_manage',
    description: 'Create, update, or delete project components or versions.',
    schema: defs.componentVersionManageSchema,
    handler: async (args) => {
      if (args.type === 'component') {
        switch (args.action) {
          case 'create': {
            if (!args.projectKey || !args.name) throw new Error('projectKey and name required');
            return ctx.client.projects.createComponent({
              project: args.projectKey,
              name: args.name,
              description: args.description,
            });
          }
          case 'update': {
            if (!args.id) throw new Error('id required for update');
            const body: Record<string, unknown> = {};
            if (args.name) body.name = args.name;
            if (args.description) body.description = args.description;
            return ctx.client.projects.updateComponent(args.id, body);
          }
          case 'delete':
            if (!args.id) throw new Error('id required for delete');
            await ctx.client.projects.deleteComponent(args.id);
            return { success: true, action: 'deleted', type: 'component', id: args.id };
        }
      } else {
        // version
        switch (args.action) {
          case 'create': {
            if (!args.projectKey || !args.name) throw new Error('projectKey and name required');
            const body: Record<string, unknown> = {
              project: args.projectKey,
              name: args.name,
            };
            if (args.description) body.description = args.description;
            if (args.releaseDate) body.releaseDate = args.releaseDate;
            if (args.released !== undefined) body.released = args.released;
            if (args.archived !== undefined) body.archived = args.archived;
            return ctx.client.projects.createVersion(body);
          }
          case 'update': {
            if (!args.id) throw new Error('id required for update');
            const body: Record<string, unknown> = {};
            if (args.name) body.name = args.name;
            if (args.description) body.description = args.description;
            if (args.releaseDate) body.releaseDate = args.releaseDate;
            if (args.released !== undefined) body.released = args.released;
            if (args.archived !== undefined) body.archived = args.archived;
            return ctx.client.projects.updateVersion(args.id, body);
          }
          case 'delete':
            if (!args.id) throw new Error('id required for delete');
            await ctx.client.projects.deleteVersion(args.id);
            return { success: true, action: 'deleted', type: 'version', id: args.id };
        }
      }
    },
  });
}

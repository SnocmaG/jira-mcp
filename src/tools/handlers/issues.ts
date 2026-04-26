import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ServerContext } from '../../server.js';
import { registerTool } from '../registry.js';
import { htmlToMarkdown } from '../../fields/adf-to-markdown.js';
import { markdownToAdf } from '../../fields/markdown-to-adf.js';
import * as defs from '../definitions/issues.js';

export function registerIssueTools(server: McpServer, ctx: ServerContext): void {
  // issue_get
  registerTool(server, ctx, {
    name: 'issue_get',
    description: 'Get a Jira issue by key or ID. Returns fields with description rendered as markdown.',
    schema: defs.issueGetSchema,
    handler: async (args) => {
      const params: Record<string, unknown> = {};
      if (args.fields) params.fields = args.fields.join(',');
      params.expand = 'renderedFields';

      const issue = await ctx.client.issues.get(args.issueKey, params);

      // Convert rendered HTML fields to markdown
      if (issue.renderedFields) {
        if (issue.renderedFields.description) {
          issue.renderedFields.description = htmlToMarkdown(issue.renderedFields.description);
        }
        if (issue.renderedFields.environment) {
          issue.renderedFields.environment = htmlToMarkdown(issue.renderedFields.environment);
        }
        // Convert rendered comments
        if (issue.renderedFields.comment?.comments) {
          for (const c of issue.renderedFields.comment.comments) {
            if (c.body) c.body = htmlToMarkdown(c.body);
          }
        }
      }

      return issue;
    },
  });

  // issue_create
  registerTool(server, ctx, {
    name: 'issue_create',
    description: 'Create a new Jira issue. Accepts friendly field names and markdown description.',
    schema: defs.issueCreateSchema,
    handler: async (args) => {
      const fields: Record<string, unknown> = {
        project: { key: args.projectKey },
        issuetype: { name: args.issueType },
        summary: args.summary,
      };

      if (args.description) {
        fields.description = markdownToAdf(args.description);
      }
      if (args.priority) {
        fields.priority = { name: args.priority };
      }
      if (args.assignee) {
        fields.assignee = { accountId: args.assignee };
      }
      if (args.labels) {
        fields.labels = args.labels;
      }
      if (args.components) {
        fields.components = args.components.map((name: string) => ({ name }));
      }

      // Resolve custom fields
      if (args.customFields) {
        const resolved = await ctx.fieldResolver.resolveFields(args.customFields);
        Object.assign(fields, resolved);
      }

      const created = await ctx.client.issues.create({ fields });
      const issueKey = created.key;

      // Auto-fix status: if the issue's initial status isn't mapped to any board column,
      // transition it to the first column's status so it's visible on the board.
      try {
        const boards = await ctx.client.boards.list({ projectKeyOrId: args.projectKey, type: 'scrum' }) as Array<{ id: number }>;
        if (boards.length > 0) {
          const config = await ctx.client.boards.getConfiguration(boards[0].id);
          const columns = config.columnConfig?.columns as Array<{ statuses: Array<{ id: string }> }> | undefined;
          if (columns) {
            const allBoardStatusIds = new Set(columns.flatMap(c => c.statuses.map((s: { id: string }) => s.id)));
            const issue = await ctx.client.issues.get(issueKey, { fields: 'status' });
            const currentStatusId = issue.fields?.status?.id;
            if (currentStatusId && !allBoardStatusIds.has(currentStatusId)) {
              // Find the first column's first status and transition to it
              const targetStatusId = columns[0]?.statuses?.[0]?.id;
              if (targetStatusId) {
                const transitions = await ctx.client.issues.getTransitions(issueKey);
                const match = transitions.find((t: { to?: { id: string } }) => t.to?.id === targetStatusId);
                if (match) {
                  await ctx.client.issues.doTransition(issueKey, match.id);
                }
              }
            }
          }
        }
      } catch {
        // Non-critical — issue was created successfully, just couldn't auto-fix status
      }

      return created;
    },
  });

  // issue_update
  registerTool(server, ctx, {
    name: 'issue_update',
    description: 'Update fields on an existing Jira issue. Only specified fields are changed.',
    schema: defs.issueUpdateSchema,
    handler: async (args) => {
      const fields: Record<string, unknown> = {};

      if (args.summary !== undefined) fields.summary = args.summary;
      if (args.description !== undefined) {
        fields.description = markdownToAdf(args.description);
      }
      if (args.priority !== undefined) {
        fields.priority = { name: args.priority };
      }
      if (args.assignee !== undefined) {
        fields.assignee = args.assignee ? { accountId: args.assignee } : null;
      }
      if (args.labels !== undefined) {
        fields.labels = args.labels;
      }
      if (args.components !== undefined) {
        fields.components = args.components.map((name: string) => ({ name }));
      }
      if (args.customFields) {
        const resolved = await ctx.fieldResolver.resolveFields(args.customFields);
        Object.assign(fields, resolved);
      }

      await ctx.client.issues.update(args.issueKey, { fields });
      return { success: true, issueKey: args.issueKey };
    },
  });

  // issue_delete
  registerTool(server, ctx, {
    name: 'issue_delete',
    description: 'Delete a Jira issue. This is a destructive operation that requires confirmation.',
    schema: defs.issueDeleteSchema,
    handler: async (args) => {
      await ctx.client.issues.delete(args.issueKey, args.deleteSubtasks);
      return { success: true, deleted: args.issueKey };
    },
  });

  // issue_transition
  registerTool(server, ctx, {
    name: 'issue_transition',
    description: 'Transition a Jira issue to a new status. Accepts transition name (resolved server-side).',
    schema: defs.issueTransitionSchema,
    handler: async (args) => {
      const transitions = await ctx.client.issues.getTransitions(args.issueKey);
      const needle = args.transitionName.toLowerCase();
      // Match by transition name first, then fall back to target status name
      const match = transitions.find(
        (t: { name: string }) => t.name.toLowerCase() === needle
      ) ?? transitions.find(
        (t: { to?: { name: string } }) => t.to?.name?.toLowerCase() === needle
      );
      if (!match) {
        const available = transitions.map((t: { name: string; to?: { name: string } }) =>
          `${t.name} → ${t.to?.name ?? '?'}`
        ).join(', ');
        throw new Error(`Transition "${args.transitionName}" not found. Available: ${available}`);
      }
      await ctx.client.issues.doTransition(args.issueKey, match.id);
      return { success: true, issueKey: args.issueKey, transition: match.name, newStatus: match.to?.name };
    },
  });

  // issue_search
  registerTool(server, ctx, {
    name: 'issue_search',
    description: 'Search Jira issues using JQL. Returns paginated results.',
    schema: defs.issueSearchSchema,
    handler: async (args) => {
      return ctx.client.search.search(args.jql, args.fields, args.maxResults, args.startAt);
    },
  });

  // issue_link
  registerTool(server, ctx, {
    name: 'issue_link',
    description: 'Create a link between two Jira issues.',
    schema: defs.issueLinkSchema,
    handler: async (args) => {
      await ctx.client.issues.link({
        type: { name: args.linkType },
        inwardIssue: { key: args.inwardIssue },
        outwardIssue: { key: args.outwardIssue },
      });
      return { success: true, link: `${args.inwardIssue} -[${args.linkType}]-> ${args.outwardIssue}` };
    },
  });

  // issue_attach
  registerTool(server, ctx, {
    name: 'issue_attach',
    description: 'Attach a file to a Jira issue using base64-encoded content.',
    schema: defs.issueAttachSchema,
    handler: async (args) => {
      const buffer = Buffer.from(args.contentBase64, 'base64');
      return ctx.client.issues.addAttachment(args.issueKey, args.filename, buffer);
    },
  });

  // add_comment
  registerTool(server, ctx, {
    name: 'add_comment',
    description: 'Add a comment to a Jira issue. Accepts markdown body.',
    schema: defs.addCommentSchema,
    handler: async (args) => {
      const body: Record<string, unknown> = {
        body: markdownToAdf(args.body),
      };
      if (args.visibility) {
        body.visibility = args.visibility;
      }
      return ctx.client.issues.addComment(args.issueKey, body);
    },
  });

  // manage_watchers
  registerTool(server, ctx, {
    name: 'manage_watchers',
    description: 'List, add, or remove watchers on a Jira issue.',
    schema: defs.manageWatchersSchema,
    handler: async (args) => {
      switch (args.action) {
        case 'list':
          return ctx.client.issues.getWatchers(args.issueKey);
        case 'add':
          if (!args.accountId) throw new Error('accountId required for add');
          await ctx.client.issues.addWatcher(args.issueKey, args.accountId);
          return { success: true, action: 'added', accountId: args.accountId };
        case 'remove':
          if (!args.accountId) throw new Error('accountId required for remove');
          await ctx.client.issues.removeWatcher(args.issueKey, args.accountId);
          return { success: true, action: 'removed', accountId: args.accountId };
      }
    },
  });

  // issue_remote_links
  registerTool(server, ctx, {
    name: 'issue_remote_links',
    description: 'List, add, or remove remote links on a Jira issue.',
    schema: defs.issueRemoteLinksSchema,
    handler: async (args) => {
      switch (args.action) {
        case 'list':
          return ctx.client.issues.getRemoteLinks(args.issueKey);
        case 'add': {
          if (!args.url) throw new Error('url is required for add');
          if (!args.title) throw new Error('title is required for add');
          const body: Record<string, unknown> = {
            object: {
              url: args.url,
              title: args.title,
              ...(args.summary ? { summary: args.summary } : {}),
              ...(args.iconUrl ? { icon: { url16x16: args.iconUrl } } : {}),
            },
          };
          return ctx.client.issues.addRemoteLink(args.issueKey, body);
        }
        case 'remove':
          if (!args.remoteLinkId) throw new Error('remoteLinkId is required for remove');
          await ctx.client.issues.removeRemoteLink(args.issueKey, args.remoteLinkId);
          return { success: true, action: 'removed', remoteLinkId: args.remoteLinkId };
      }
    },
  });

  // manage_worklogs
  registerTool(server, ctx, {
    name: 'manage_worklogs',
    description: 'List, add, update, or delete worklogs on a Jira issue.',
    schema: defs.manageWorklogsSchema,
    handler: async (args) => {
      switch (args.action) {
        case 'list':
          return ctx.client.issues.getWorklogs(args.issueKey);
        case 'add': {
          const body: Record<string, unknown> = {};
          if (args.timeSpent) body.timeSpent = args.timeSpent;
          if (args.started) body.started = args.started;
          if (args.comment) body.comment = markdownToAdf(args.comment);
          return ctx.client.issues.addWorklog(args.issueKey, body);
        }
        case 'update': {
          if (!args.worklogId) throw new Error('worklogId required for update');
          const body: Record<string, unknown> = {};
          if (args.timeSpent) body.timeSpent = args.timeSpent;
          if (args.started) body.started = args.started;
          if (args.comment) body.comment = markdownToAdf(args.comment);
          return ctx.client.issues.updateWorklog(args.issueKey, args.worklogId, body);
        }
        case 'delete':
          if (!args.worklogId) throw new Error('worklogId required for delete');
          await ctx.client.issues.deleteWorklog(args.issueKey, args.worklogId);
          return { success: true, action: 'deleted', worklogId: args.worklogId };
      }
    },
  });
}

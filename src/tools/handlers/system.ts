import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ServerContext } from '../../server.js';
import { registerTool } from '../registry.js';
import { markdownToAdf } from '../../fields/markdown-to-adf.js';
import * as defs from '../definitions/system.js';

function normalizeFieldValues(fields: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...fields };
  if (typeof out.priority === 'string') out.priority = { name: out.priority };
  if (typeof out.assignee === 'string') out.assignee = out.assignee ? { accountId: out.assignee } : null;
  if (typeof out.description === 'string') out.description = markdownToAdf(out.description as string);
  if (Array.isArray(out.components)) {
    out.components = (out.components as unknown[]).map(c => typeof c === 'string' ? { name: c } : c);
  }
  if (typeof out.issuetype === 'string') out.issuetype = { name: out.issuetype };
  return out;
}

// We need a way to re-invoke handlers by tool name.
// Import all handler registration functions to build a dispatch map.
// Instead, we store the original handler in the confirmation store and re-execute.

export function registerSystemTools(server: McpServer, ctx: ServerContext): void {
  registerTool(server, ctx, {
    name: 'confirm_operation',
    description: 'Confirm a destructive operation using the token received from a prior tool call. Token expires in 60 seconds.',
    schema: defs.confirmOperationSchema,
    handler: async (args) => {
      const op = ctx.confirmations.validate(args.token);
      if (!op) {
        throw new Error('Invalid or expired confirmation token. Please re-initiate the operation.');
      }

      // Re-dispatch to the original tool's handler
      // We need to call the Jira API directly based on the stored tool name and args
      return executeConfirmedOperation(ctx, op.toolName, op.args);
    },
  });
}

async function executeConfirmedOperation(
  ctx: ServerContext,
  toolName: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  switch (toolName) {
    case 'issue_delete': {
      await ctx.client.issues.delete(
        args.issueKey as string,
        (args.deleteSubtasks as boolean) ?? false,
      );
      return { success: true, deleted: args.issueKey };
    }
    case 'project_manage': {
      const action = args.action as string;
      if (action === 'archive') {
        await ctx.client.projects.archive(args.key as string);
        return { success: true, action: 'archived', project: args.key };
      }
      if (action === 'create') {
        const body: Record<string, unknown> = {
          key: args.key,
          name: args.name,
          projectTypeKey: args.projectTypeKey ?? 'software',
        };
        if (args.leadAccountId) body.leadAccountId = args.leadAccountId;
        if (args.description) body.description = args.description;
        return ctx.client.projects.create(body);
      }
      if (action === 'update') {
        const body: Record<string, unknown> = {};
        if (args.name) body.name = args.name;
        if (args.leadAccountId) body.leadAccountId = args.leadAccountId;
        if (args.description) body.description = args.description;
        return ctx.client.projects.update(args.key as string, body);
      }
      throw new Error(`Unknown project action: ${action}`);
    }
    case 'bulk_issue_edit': {
      const issues = args.issues as Array<{ issueKey: string; fields: Record<string, unknown> }>;
      const results: Array<{ issueKey: string; success: boolean; error?: string }> = [];
      for (const item of issues) {
        try {
          const resolved = await ctx.fieldResolver.resolveFields(item.fields);
          const normalized = normalizeFieldValues(resolved);
          await ctx.client.issues.update(item.issueKey, { fields: normalized });
          results.push({ issueKey: item.issueKey, success: true });
        } catch (err) {
          results.push({ issueKey: item.issueKey, success: false, error: String(err) });
        }
      }
      return { total: results.length, succeeded: results.filter(r => r.success).length, failed: results.filter(r => !r.success).length, results };
    }
    case 'bulk_issue_transition': {
      const issueKeys = args.issueKeys as string[];
      const transitionName = args.transitionName as string;
      const results: Array<{ issueKey: string; success: boolean; error?: string }> = [];
      for (const issueKey of issueKeys) {
        try {
          const transitions = await ctx.client.issues.getTransitions(issueKey);
          const match = transitions.find(
            (t: { name: string }) => t.name.toLowerCase() === transitionName.toLowerCase()
          );
          if (!match) throw new Error(`Transition "${transitionName}" not available`);
          await ctx.client.issues.doTransition(issueKey, match.id);
          results.push({ issueKey, success: true });
        } catch (err) {
          results.push({ issueKey, success: false, error: String(err) });
        }
      }
      return { total: results.length, succeeded: results.filter(r => r.success).length, failed: results.filter(r => !r.success).length, results };
    }
    case 'sprint_manage': {
      if (args.action === 'delete') {
        await ctx.client.boards.deleteSprint(args.sprintId as number);
        return { success: true, deleted: args.sprintId };
      }
      throw new Error(`Unexpected sprint action for confirmation: ${args.action}`);
    }
    case 'confluence_page_delete': {
      await ctx.client.confluence.deletePage(args.pageId as string);
      return { success: true, deleted: args.pageId };
    }
    default:
      throw new Error(`No confirmation handler for tool: ${toolName}`);
  }
}

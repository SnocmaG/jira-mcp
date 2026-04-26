import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ServerContext } from '../../server.js';
import { registerTool } from '../registry.js';
import { markdownToAdf } from '../../fields/markdown-to-adf.js';
import * as defs from '../definitions/bulk.js';

/** Wrap raw field values into the object format Jira expects. */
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

export function registerBulkTools(server: McpServer, ctx: ServerContext): void {
  // bulk_issue_edit
  registerTool(server, ctx, {
    name: 'bulk_issue_edit',
    description: 'Bulk update fields on multiple Jira issues. Destructive — requires confirmation. Max 500 issues.',
    schema: defs.bulkIssueEditSchema,
    handler: async (args) => {
      const results: Array<{ issueKey: string; success: boolean; error?: string }> = [];

      // Process in parallel batches of 10
      const batchSize = 10;
      for (let i = 0; i < args.issues.length; i += batchSize) {
        const batch = args.issues.slice(i, i + batchSize);
        const batchResults = await Promise.allSettled(
          batch.map(async (item: { issueKey: string; fields: Record<string, unknown> }) => {
            const resolved = await ctx.fieldResolver.resolveFields(item.fields);
            const normalized = normalizeFieldValues(resolved);
            await ctx.client.issues.update(item.issueKey, { fields: normalized });
            return item.issueKey;
          })
        );

        for (let j = 0; j < batchResults.length; j++) {
          const r = batchResults[j];
          if (r.status === 'fulfilled') {
            results.push({ issueKey: r.value, success: true });
          } else {
            results.push({ issueKey: batch[j].issueKey, success: false, error: String(r.reason) });
          }
        }
      }

      const succeeded = results.filter(r => r.success).length;
      const failed = results.filter(r => !r.success).length;
      return { total: results.length, succeeded, failed, results };
    },
  });

  // bulk_issue_transition
  registerTool(server, ctx, {
    name: 'bulk_issue_transition',
    description: 'Bulk transition multiple Jira issues. Destructive — requires confirmation. Max 100 issues.',
    schema: defs.bulkIssueTransitionSchema,
    handler: async (args) => {
      const results: Array<{ issueKey: string; success: boolean; error?: string }> = [];

      const batchSize = 10;
      for (let i = 0; i < args.issueKeys.length; i += batchSize) {
        const batch = args.issueKeys.slice(i, i + batchSize);
        const batchResults = await Promise.allSettled(
          batch.map(async (issueKey: string) => {
            const transitions = await ctx.client.issues.getTransitions(issueKey);
            const match = transitions.find(
              (t: { name: string }) => t.name.toLowerCase() === args.transitionName.toLowerCase()
            );
            if (!match) throw new Error(`Transition "${args.transitionName}" not available for ${issueKey}`);
            await ctx.client.issues.doTransition(issueKey, match.id);
            return issueKey;
          })
        );

        for (let j = 0; j < batchResults.length; j++) {
          const r = batchResults[j];
          if (r.status === 'fulfilled') {
            results.push({ issueKey: r.value, success: true });
          } else {
            results.push({ issueKey: batch[j], success: false, error: String(r.reason) });
          }
        }
      }

      const succeeded = results.filter(r => r.success).length;
      const failed = results.filter(r => !r.success).length;
      return { total: results.length, succeeded, failed, results };
    },
  });
}

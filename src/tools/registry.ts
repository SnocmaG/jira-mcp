import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { z } from 'zod';
import type { ServerContext } from '../server.js';
import { getToolTier } from '../policy/tiers.js';
import { normalizeError } from '../errors/normalizer.js';
import { logger } from '../utils/logger.js';

type ToolHandler<T extends z.ZodType> = (
  args: z.infer<T>,
  ctx: ServerContext,
) => Promise<unknown>;

interface ToolDef<T extends z.ZodType> {
  name: string;
  description: string;
  schema: Record<string, z.ZodType>;
  handler: ToolHandler<T>;
  annotations?: Record<string, unknown>;
}

export function registerTool<T extends z.ZodType>(
  server: McpServer,
  ctx: ServerContext,
  def: ToolDef<T>,
): void {
  const tier = getToolTier(def.name);

  const annotations: Record<string, unknown> = {
    ...(def.annotations ?? {}),
  };
  if (tier === 'read') annotations.readOnlyHint = true;
  if (tier === 'destructive') annotations.destructiveHint = true;

  server.tool(
    def.name,
    def.description,
    def.schema,
    async (args: Record<string, unknown>) => {
      const start = Date.now();
      try {
        // Policy check
        ctx.policy.check(def.name, args);

        // Confirmation check
        if (ctx.policy.requiresConfirmation(def.name, args)) {
          const summary = buildConfirmationSummary(def.name, args);
          const token = ctx.confirmations.create(def.name, args, summary);

          ctx.audit.log({
            timestamp: new Date().toISOString(),
            tool: def.name,
            tier,
            args,
            result: 'pending_confirmation',
            durationMs: Date.now() - start,
          });

          return {
            content: [{
              type: 'text' as const,
              text: JSON.stringify({
                status: 'pending_confirmation',
                message: `⚠️ This is a destructive operation that requires confirmation.`,
                summary,
                confirmationToken: token,
                instruction: `To proceed, call confirm_operation with token "${token}". Token expires in 60 seconds.`,
              }, null, 2),
            }],
          };
        }

        // Execute
        const result = await def.handler(args as z.infer<T>, ctx);

        ctx.audit.log({
          timestamp: new Date().toISOString(),
          tool: def.name,
          tier,
          args,
          result: 'success',
          durationMs: Date.now() - start,
        });

        return {
          content: [{
            type: 'text' as const,
            text: typeof result === 'string' ? result : JSON.stringify(result, null, 2),
          }],
        };
      } catch (err) {
        const error = normalizeError(err);

        // Invalidate cache on write 400 errors
        if (tier !== 'read' && error.statusCode === 400) {
          ctx.cache.invalidateAll();
          logger.warn('Cache invalidated due to 400 on write operation', { tool: def.name });
        }

        ctx.audit.log({
          timestamp: new Date().toISOString(),
          tool: def.name,
          tier,
          args,
          result: error.code === 'POLICY_VIOLATION' ? 'blocked' : 'error',
          error: error.message,
          durationMs: Date.now() - start,
        });

        return {
          content: [{
            type: 'text' as const,
            text: JSON.stringify({
              error: error.code,
              message: error.message,
              ...(error.details ? { details: error.details } : {}),
            }, null, 2),
          }],
          isError: true,
        };
      }
    },
  );
}

function buildConfirmationSummary(toolName: string, args: Record<string, unknown>): string {
  switch (toolName) {
    case 'issue_delete':
      return `Delete issue ${args.issueKey}${args.deleteSubtasks ? ' and all subtasks' : ''}`;
    case 'project_manage':
      return `${args.action} project ${args.projectKey ?? args.key ?? ''}`;
    case 'bulk_issue_edit':
      return `Bulk edit ${(args.issues as unknown[])?.length ?? 0} issues`;
    case 'bulk_issue_transition':
      return `Bulk transition ${(args.issueKeys as unknown[])?.length ?? 0} issues to "${args.transitionName}"`;
    case 'sprint_manage':
      return `${args.action} sprint ${args.sprintId ?? ''}`;
    case 'confluence_page_delete':
      return `Delete Confluence page ${args.pageId}`;
    default:
      return `Execute ${toolName} with args: ${JSON.stringify(args)}`;
  }
}

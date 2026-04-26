import type { Guardrails } from '../config/schema.js';
import { getToolTier, type Tier } from './tiers.js';
import { PolicyError } from '../errors/index.js';
import { extractProjectKey } from '../utils/jql.js';

export class PolicyEngine {
  constructor(private guardrails: Guardrails) {}

  check(toolName: string, args: Record<string, unknown>): void {
    const tier = getToolTier(toolName);

    if (this.guardrails.readOnly && tier !== 'read') {
      throw new PolicyError(`Server is in read-only mode. Tool "${toolName}" (${tier}) is blocked.`);
    }

    if (tier === 'destructive' && !this.guardrails.allowDestructive) {
      throw new PolicyError(`Destructive operations are disabled. Tool "${toolName}" is blocked.`);
    }

    // Project allow/blocklist
    this.checkProjectAccess(toolName, args);

    // Bulk caps
    this.checkBulkCaps(toolName, args);
  }

  requiresConfirmation(toolName: string, args: Record<string, unknown>): boolean {
    if (!this.guardrails.confirmDestructive) return false;

    const tier = getToolTier(toolName);
    if (tier === 'destructive') return true;

    // sprint_manage with delete action
    if (toolName === 'sprint_manage' && args.action === 'delete') return true;

    return false;
  }

  private checkProjectAccess(toolName: string, args: Record<string, unknown>): void {
    const { allowedProjects, blockedProjects } = this.guardrails;
    if (allowedProjects.length === 0 && blockedProjects.length === 0) return;

    const projectKey = this.extractProject(args);
    if (!projectKey) return;

    if (allowedProjects.length > 0 && !allowedProjects.includes(projectKey)) {
      throw new PolicyError(`Project "${projectKey}" is not in the allowed projects list.`);
    }

    if (blockedProjects.includes(projectKey)) {
      throw new PolicyError(`Project "${projectKey}" is blocked.`);
    }
  }

  private extractProject(args: Record<string, unknown>): string | null {
    if (typeof args.projectKey === 'string') return args.projectKey;
    if (typeof args.issueKey === 'string') {
      try { return extractProjectKey(args.issueKey); } catch { return null; }
    }
    if (typeof args.projectIdOrKey === 'string') return args.projectIdOrKey;
    return null;
  }

  private checkBulkCaps(toolName: string, args: Record<string, unknown>): void {
    if (toolName === 'bulk_issue_edit') {
      const issues = args.issues as unknown[];
      if (Array.isArray(issues) && issues.length > this.guardrails.maxBulkEdit) {
        throw new PolicyError(`Bulk edit capped at ${this.guardrails.maxBulkEdit} issues. Got ${issues.length}.`);
      }
    }
    if (toolName === 'bulk_issue_transition') {
      const issueKeys = args.issueKeys as unknown[];
      if (Array.isArray(issueKeys) && issueKeys.length > this.guardrails.maxBulkDelete) {
        throw new PolicyError(`Bulk transition capped at ${this.guardrails.maxBulkDelete} issues. Got ${issueKeys.length}.`);
      }
    }
  }
}

export { ConfirmationStore } from './confirmation.js';
export { getToolTier, type Tier } from './tiers.js';

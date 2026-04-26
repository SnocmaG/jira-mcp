import { z } from 'zod';

export const bulkIssueEditSchema = {
  issues: z.array(z.object({
    issueKey: z.string().describe('Issue key'),
    fields: z.record(z.unknown()).describe('Fields to update (friendly names supported)'),
  })).max(500).describe('Issues to update (max 500)'),
};

export const bulkIssueTransitionSchema = {
  issueKeys: z.array(z.string()).max(100).describe('Issue keys to transition (max 100)'),
  transitionName: z.string().describe('Transition name to apply to all issues'),
};

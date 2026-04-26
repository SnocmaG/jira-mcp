import { z } from 'zod';

export const jsmServiceDeskGetSchema = {
  serviceDeskId: z.number().optional().describe('Service desk ID. If omitted, lists all.'),
};

export const jsmRequestManageSchema = {
  action: z.enum(['create', 'get', 'list', 'comment', 'transition']).describe('Request action'),
  serviceDeskId: z.number().optional().describe('Service desk ID (required for create/list)'),
  issueKey: z.string().optional().describe('Issue key (required for get/comment/transition)'),
  requestTypeId: z.number().optional().describe('Request type ID (for create)'),
  summary: z.string().optional().describe('Summary (for create)'),
  description: z.string().optional().describe('Description (for create)'),
  raiseOnBehalfOf: z.string().optional().describe('Account ID to raise on behalf of'),
  commentBody: z.string().optional().describe('Comment text (for comment action)'),
  isPublic: z.boolean().optional().default(true).describe('Whether comment is public'),
  transitionId: z.string().optional().describe('Transition ID (for transition action)'),
};

export const jsmSlaGetSchema = {
  issueKey: z.string().describe('Issue key to get SLA info for'),
};

export const jsmCustomerManageSchema = {
  action: z.enum(['list', 'add', 'remove']).describe('Customer action'),
  serviceDeskId: z.number().describe('Service desk ID'),
  accountIds: z.array(z.string()).optional().describe('Account IDs (for add)'),
  accountId: z.string().optional().describe('Account ID (for remove)'),
};

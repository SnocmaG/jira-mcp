import { z } from 'zod';

export const boardGetSchema = {
  boardId: z.number().optional().describe('Board ID to get. If omitted, lists all boards.'),
  projectKeyOrId: z.string().optional().describe('Filter boards by project'),
  type: z.enum(['scrum', 'kanban', 'simple']).optional().describe('Filter by board type'),
};

export const sprintManageSchema = {
  action: z.enum(['list', 'get', 'create', 'update', 'start', 'close', 'delete']).describe('Sprint action'),
  boardId: z.number().optional().describe('Board ID (required for list)'),
  sprintId: z.number().optional().describe('Sprint ID (required for get/update/start/close/delete)'),
  name: z.string().optional().describe('Sprint name (for create/update)'),
  goal: z.string().optional().describe('Sprint goal (for create/update)'),
  startDate: z.string().optional().describe('Start date ISO 8601 (for create/update/start)'),
  endDate: z.string().optional().describe('End date ISO 8601 (for create/update/start)'),
  state: z.enum(['active', 'future', 'closed']).optional().describe('Filter sprints by state (for list)'),
};

export const backlogManageSchema = {
  action: z.enum(['move_to_backlog', 'move_to_sprint', 'rank']).describe('Backlog action'),
  issueKeys: z.array(z.string()).describe('Issue keys to move/rank'),
  sprintId: z.number().optional().describe('Target sprint ID (for move_to_sprint)'),
  rankBeforeIssue: z.string().optional().describe('Rank before this issue key'),
  rankAfterIssue: z.string().optional().describe('Rank after this issue key'),
};

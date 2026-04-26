import { z } from 'zod';

export const filterManageSchema = {
  action: z.enum(['list', 'get', 'create', 'update', 'delete']).describe('Filter action'),
  filterId: z.number().optional().describe('Filter ID (for get/update/delete)'),
  name: z.string().optional().describe('Filter name (for create/update)'),
  jql: z.string().optional().describe('JQL query (for create/update)'),
  description: z.string().optional().describe('Filter description'),
  favourite: z.boolean().optional().describe('Mark as favourite'),
};

export const dashboardGetSchema = {
  dashboardId: z.number().optional().describe('Dashboard ID. If omitted, lists all.'),
};

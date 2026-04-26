import { z } from 'zod';

export const userFindSchema = {
  query: z.string().optional().describe('Search by name or email'),
  accountId: z.string().optional().describe('Get user by account ID'),
};

export const permissionCheckSchema = {
  permissions: z.array(z.string()).describe('Permission keys to check (e.g. BROWSE_PROJECTS, EDIT_ISSUES)'),
  projectKey: z.string().optional().describe('Project context'),
  issueKey: z.string().optional().describe('Issue context'),
};

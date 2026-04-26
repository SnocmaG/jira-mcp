import { z } from 'zod';

export const projectGetSchema = {
  projectKey: z.string().optional().describe('Project key or ID. If omitted, lists all projects.'),
};

export const projectManageSchema = {
  action: z.enum(['create', 'update', 'archive']).describe('Project action (delete is permanently blocked)'),
  key: z.string().optional().describe('Project key (for create/update/archive)'),
  name: z.string().optional().describe('Project name'),
  projectTypeKey: z.enum(['software', 'service_desk', 'business']).optional().describe('Project type (for create)'),
  leadAccountId: z.string().optional().describe('Project lead account ID'),
  description: z.string().optional().describe('Project description'),
  assigneeType: z.enum(['PROJECT_LEAD', 'UNASSIGNED']).optional().describe('Default assignee type'),
};

export const projectGetMetadataSchema = {
  projectKey: z.string().describe('Project key'),
  resource: z.enum([
    'issue_types', 'statuses', 'priorities', 'components', 'versions', 'fields', 'transitions',
  ]).describe('Metadata resource to retrieve'),
  issueTypeId: z.string().optional().describe('Issue type ID (required when resource is "fields" or "transitions")'),
};

export const componentVersionManageSchema = {
  action: z.enum(['create', 'update', 'delete']).describe('Action'),
  type: z.enum(['component', 'version']).describe('Resource type'),
  id: z.string().optional().describe('Component/version ID (for update/delete)'),
  projectKey: z.string().optional().describe('Project key (for create)'),
  name: z.string().optional().describe('Name'),
  description: z.string().optional().describe('Description'),
  // Version-specific
  releaseDate: z.string().optional().describe('Release date (for versions)'),
  released: z.boolean().optional().describe('Released flag (for versions)'),
  archived: z.boolean().optional().describe('Archived flag (for versions)'),
};

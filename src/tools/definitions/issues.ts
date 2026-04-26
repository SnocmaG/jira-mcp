import { z } from 'zod';

export const issueGetSchema = {
  issueKey: z.string().describe('Issue key (e.g. PROJECT-123) or issue ID'),
  fields: z.array(z.string()).optional().describe('Specific fields to return'),
  expand: z.array(z.string()).optional().describe('Fields to expand (e.g. renderedFields)'),
};

export const issueCreateSchema = {
  projectKey: z.string().describe('Project key (e.g. PROJECT)'),
  issueType: z.string().describe('Issue type name (e.g. Bug, Task, Story)'),
  summary: z.string().describe('Issue summary/title'),
  description: z.string().optional().describe('Issue description in markdown'),
  priority: z.string().optional().describe('Priority name (e.g. High, Medium, Low)'),
  assignee: z.string().optional().describe('Assignee account ID or email'),
  labels: z.array(z.string()).optional().describe('Labels to apply'),
  components: z.array(z.string()).optional().describe('Component names'),
  customFields: z.record(z.unknown()).optional().describe('Custom fields as {friendlyName: value}'),
};

export const issueUpdateSchema = {
  issueKey: z.string().describe('Issue key (e.g. PROJECT-123)'),
  summary: z.string().optional().describe('New summary'),
  description: z.string().optional().describe('New description in markdown'),
  priority: z.string().optional().describe('New priority name'),
  assignee: z.string().optional().describe('New assignee account ID'),
  labels: z.array(z.string()).optional().describe('New labels (replaces existing)'),
  components: z.array(z.string()).optional().describe('New component names'),
  customFields: z.record(z.unknown()).optional().describe('Custom fields to update'),
};

export const issueDeleteSchema = {
  issueKey: z.string().describe('Issue key to delete'),
  deleteSubtasks: z.boolean().optional().default(false).describe('Also delete subtasks'),
};

export const issueTransitionSchema = {
  issueKey: z.string().describe('Issue key (e.g. PROJECT-123)'),
  transitionName: z.string().describe('Transition name (e.g. "In Progress", "Done")'),
};

export const issueSearchSchema = {
  jql: z.string().describe('JQL query string'),
  fields: z.array(z.string()).optional().describe('Fields to return'),
  maxResults: z.number().optional().default(50).describe('Max results per page'),
  startAt: z.number().optional().default(0).describe('Start index for pagination'),
};

export const issueLinkSchema = {
  inwardIssue: z.string().describe('Inward issue key (e.g. PROJECT-123)'),
  outwardIssue: z.string().describe('Outward issue key (e.g. PROJECT-456)'),
  linkType: z.string().describe('Link type name (e.g. "Blocks", "Relates to", "Duplicate")'),
};

export const issueAttachSchema = {
  issueKey: z.string().describe('Issue key to attach to'),
  filename: z.string().describe('Filename for the attachment'),
  contentBase64: z.string().describe('File content as base64 string'),
};

export const addCommentSchema = {
  issueKey: z.string().describe('Issue key to comment on'),
  body: z.string().describe('Comment body in markdown'),
  visibility: z.object({
    type: z.enum(['group', 'role']),
    value: z.string(),
  }).optional().describe('Restrict comment visibility'),
};

export const manageWatchersSchema = {
  issueKey: z.string().describe('Issue key'),
  action: z.enum(['list', 'add', 'remove']).describe('Action to perform'),
  accountId: z.string().optional().describe('Account ID (required for add/remove)'),
};

export const issueRemoteLinksSchema = {
  issueKey: z.string().describe('Issue key (e.g. PROJECT-123)'),
  action: z.enum(['list', 'add', 'remove']).describe('Action to perform'),
  remoteLinkId: z.string().optional().describe('Remote link ID (required for remove)'),
  url: z.string().optional().describe('URL of the remote link (required for add)'),
  title: z.string().optional().describe('Title of the remote link (required for add)'),
  summary: z.string().optional().describe('Summary/description of the remote link'),
  iconUrl: z.string().optional().describe('Icon URL for the remote link'),
};

export const manageWorklogsSchema = {
  issueKey: z.string().describe('Issue key'),
  action: z.enum(['list', 'add', 'update', 'delete']).describe('Action to perform'),
  worklogId: z.string().optional().describe('Worklog ID (required for update/delete)'),
  timeSpent: z.string().optional().describe('Time spent (e.g. "2h 30m")'),
  started: z.string().optional().describe('Start date-time (ISO 8601)'),
  comment: z.string().optional().describe('Worklog comment'),
};

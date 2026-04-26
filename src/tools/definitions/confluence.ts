import { z } from 'zod';

export const confluenceSearchSchema = {
  cql: z.string().describe('Confluence Query Language (CQL) search string (e.g. "type=page AND space=DEV AND text~\'architecture\'")'),
  limit: z.number().optional().default(25).describe('Max results to return'),
};

export const confluencePageGetSchema = {
  pageId: z.string().describe('Confluence page ID'),
  rawAdf: z.boolean().optional().default(false).describe('Return raw Atlas Doc Format JSON instead of markdown'),
};

export const confluencePageCreateSchema = {
  spaceId: z.string().describe('Space ID to create the page in'),
  title: z.string().describe('Page title'),
  body: z.string().describe('Page body in markdown (converted to storage format)'),
  parentId: z.string().optional().describe('Parent page ID for nested pages'),
  rawAdf: z.boolean().optional().default(false).describe('Treat body as raw ADF JSON instead of markdown'),
};

export const confluencePageUpdateSchema = {
  pageId: z.string().describe('Page ID to update'),
  title: z.string().describe('New page title'),
  body: z.string().describe('New page body in markdown (converted to storage format)'),
  version: z.number().optional().describe('Version number (auto-incremented if omitted)'),
  rawAdf: z.boolean().optional().default(false).describe('Treat body as raw ADF JSON instead of markdown'),
};

export const confluencePageChildrenSchema = {
  pageId: z.string().describe('Parent page ID'),
  limit: z.number().optional().default(25).describe('Max results'),
};

export const confluenceCommentGetSchema = {
  pageId: z.string().describe('Page ID to get comments for'),
  type: z.enum(['footer', 'inline', 'all']).optional().default('all').describe('Comment type to retrieve'),
};

export const confluenceCommentCreateSchema = {
  pageId: z.string().describe('Page ID to comment on'),
  body: z.string().describe('Comment body in markdown'),
  type: z.enum(['footer', 'inline']).optional().default('footer').describe('Comment type'),
  textSelection: z.string().optional().describe('Text to anchor inline comment to (required for inline type)'),
  textSelectionMatchCount: z.number().optional().describe('Number of matches for the text selection'),
  textSelectionMatchIndex: z.number().optional().describe('Which match to anchor to (0-based)'),
};

export const confluenceSpaceListSchema = {
  limit: z.number().optional().default(25).describe('Max results'),
};

export const confluenceSpacePagesSchema = {
  spaceId: z.string().describe('Space ID'),
  limit: z.number().optional().default(25).describe('Max results'),
};

export const confluenceLabelsManageSchema = {
  pageId: z.string().describe('Page ID'),
  action: z.enum(['list', 'add', 'remove']).describe('Action to perform'),
  label: z.string().optional().describe('Label name (required for add/remove)'),
};

export const confluencePageDeleteSchema = {
  pageId: z.string().describe('Page ID to delete'),
};

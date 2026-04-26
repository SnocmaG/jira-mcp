import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ServerContext } from '../../server.js';
import { registerTool } from '../registry.js';
import { htmlToMarkdown } from '../../fields/adf-to-markdown.js';
import { markdownToStorage } from '../../fields/markdown-to-storage.js';
import * as defs from '../definitions/confluence.js';

export function registerConfluenceTools(server: McpServer, ctx: ServerContext): void {
  // confluence_search
  registerTool(server, ctx, {
    name: 'confluence_search',
    description: 'Search Confluence pages using CQL (Confluence Query Language). Returns matching pages with body as markdown.',
    schema: defs.confluenceSearchSchema,
    handler: async (args) => {
      const result = await ctx.client.confluence.search(args.cql, args.limit);
      // Convert storage format bodies to markdown
      if (result.results) {
        for (const page of result.results) {
          if (page.body?.storage?.value) {
            page.body.markdown = htmlToMarkdown(page.body.storage.value);
            delete page.body.storage;
          }
        }
      }
      return result;
    },
  });

  // confluence_page_get
  registerTool(server, ctx, {
    name: 'confluence_page_get',
    description: 'Get a Confluence page by ID. Returns body as markdown by default, or raw ADF if rawAdf=true.',
    schema: defs.confluencePageGetSchema,
    handler: async (args) => {
      const format = args.rawAdf ? 'atlas_doc_format' : 'storage';
      const page = await ctx.client.confluence.getPage(args.pageId, format);

      if (!args.rawAdf && page.body?.storage?.value) {
        page.body.markdown = htmlToMarkdown(page.body.storage.value);
        delete page.body.storage;
      }
      return page;
    },
  });

  // confluence_page_create
  registerTool(server, ctx, {
    name: 'confluence_page_create',
    description: 'Create a new Confluence page. Accepts markdown body (or raw ADF with rawAdf=true).',
    schema: defs.confluencePageCreateSchema,
    handler: async (args) => {
      const bodyFormat = args.rawAdf ? 'atlas_doc_format' : 'storage';
      const body = args.rawAdf ? args.body : markdownToStorage(args.body);

      return ctx.client.confluence.createPage({
        spaceId: args.spaceId,
        title: args.title,
        body,
        parentId: args.parentId,
        bodyFormat,
      });
    },
  });

  // confluence_page_update
  registerTool(server, ctx, {
    name: 'confluence_page_update',
    description: 'Update a Confluence page. Auto-increments version. Accepts markdown body (or raw ADF with rawAdf=true).',
    schema: defs.confluencePageUpdateSchema,
    handler: async (args) => {
      const bodyFormat = args.rawAdf ? 'atlas_doc_format' : 'storage';
      const body = args.rawAdf ? args.body : markdownToStorage(args.body);

      return ctx.client.confluence.updatePage(args.pageId, {
        title: args.title,
        body,
        version: args.version,
        bodyFormat,
      });
    },
  });

  // confluence_page_children
  registerTool(server, ctx, {
    name: 'confluence_page_children',
    description: 'List direct child pages of a Confluence page.',
    schema: defs.confluencePageChildrenSchema,
    handler: async (args) => {
      return ctx.client.confluence.getChildren(args.pageId, args.limit);
    },
  });

  // confluence_comment_get
  registerTool(server, ctx, {
    name: 'confluence_comment_get',
    description: 'Get comments on a Confluence page. Supports footer, inline, or all comment types.',
    schema: defs.confluenceCommentGetSchema,
    handler: async (args) => {
      const result: Record<string, unknown> = {};

      if (args.type === 'footer' || args.type === 'all') {
        const footer = await ctx.client.confluence.getFooterComments(args.pageId);
        result.footerComments = footer.map(convertCommentBody);
      }
      if (args.type === 'inline' || args.type === 'all') {
        const inline = await ctx.client.confluence.getInlineComments(args.pageId);
        result.inlineComments = inline.map(convertCommentBody);
      }

      return result;
    },
  });

  // confluence_comment_create
  registerTool(server, ctx, {
    name: 'confluence_comment_create',
    description: 'Create a comment on a Confluence page. Footer comments by default; use type=inline with textSelection for inline comments.',
    schema: defs.confluenceCommentCreateSchema,
    handler: async (args) => {
      const storageBody = markdownToStorage(args.body);

      if (args.type === 'inline') {
        if (!args.textSelection) {
          throw new Error('textSelection is required for inline comments');
        }
        return ctx.client.confluence.createInlineComment(args.pageId, storageBody, {
          textSelection: args.textSelection,
          textSelectionMatchCount: args.textSelectionMatchCount,
          textSelectionMatchIndex: args.textSelectionMatchIndex,
        });
      }

      return ctx.client.confluence.createFooterComment(args.pageId, storageBody);
    },
  });

  // confluence_space_list
  registerTool(server, ctx, {
    name: 'confluence_space_list',
    description: 'List all accessible Confluence spaces.',
    schema: defs.confluenceSpaceListSchema,
    handler: async (args) => {
      return ctx.client.confluence.getSpaces(args.limit);
    },
  });

  // confluence_space_pages
  registerTool(server, ctx, {
    name: 'confluence_space_pages',
    description: 'List pages in a Confluence space.',
    schema: defs.confluenceSpacePagesSchema,
    handler: async (args) => {
      return ctx.client.confluence.getSpacePages(args.spaceId, args.limit);
    },
  });

  // confluence_labels_manage
  registerTool(server, ctx, {
    name: 'confluence_labels_manage',
    description: 'List, add, or remove labels on a Confluence page.',
    schema: defs.confluenceLabelsManageSchema,
    handler: async (args) => {
      switch (args.action) {
        case 'list':
          return ctx.client.confluence.getLabels(args.pageId);
        case 'add':
          if (!args.label) throw new Error('label is required for add');
          return ctx.client.confluence.addLabel(args.pageId, args.label);
        case 'remove':
          if (!args.label) throw new Error('label is required for remove');
          await ctx.client.confluence.removeLabel(args.pageId, args.label);
          return { success: true, action: 'removed', label: args.label };
      }
    },
  });

  // confluence_page_delete
  registerTool(server, ctx, {
    name: 'confluence_page_delete',
    description: 'Delete a Confluence page. This is a destructive operation that requires confirmation.',
    schema: defs.confluencePageDeleteSchema,
    handler: async (args) => {
      await ctx.client.confluence.deletePage(args.pageId);
      return { success: true, deleted: args.pageId };
    },
  });
}

function convertCommentBody(comment: unknown): unknown {
  if (!comment || typeof comment !== 'object') return comment;
  const obj = comment as Record<string, unknown>;
  const body = obj.body as Record<string, unknown> | undefined;
  if (body?.storage) {
    const storage = body.storage as Record<string, unknown>;
    if (typeof storage.value === 'string') {
      obj.bodyMarkdown = htmlToMarkdown(storage.value);
    }
  }
  return obj;
}

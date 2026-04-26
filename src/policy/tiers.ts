export type Tier = 'read' | 'write' | 'destructive';

const TOOL_TIERS: Record<string, Tier> = {
  // Read
  issue_get: 'read',
  issue_search: 'read',
  board_get: 'read',
  jsm_service_desk_get: 'read',
  jsm_sla_get: 'read',
  project_get: 'read',
  project_get_metadata: 'read',
  user_find: 'read',
  permission_check: 'read',
  dashboard_get: 'read',

  // Write
  issue_create: 'write',
  issue_update: 'write',
  issue_transition: 'write',
  issue_link: 'write',
  issue_attach: 'write',
  add_comment: 'write',
  manage_watchers: 'write',
  manage_worklogs: 'write',
  backlog_manage: 'write',
  jsm_request_manage: 'write',
  jsm_customer_manage: 'write',
  component_version_manage: 'write',
  filter_manage: 'write',

  // Destructive
  issue_delete: 'destructive',
  sprint_manage: 'write', // Default write; delete action is destructive (handled at handler level)
  project_manage: 'destructive',
  bulk_issue_edit: 'destructive',
  bulk_issue_transition: 'destructive',

  // Confluence — Read
  confluence_search: 'read',
  confluence_page_get: 'read',
  confluence_page_children: 'read',
  confluence_comment_get: 'read',
  confluence_space_list: 'read',
  confluence_space_pages: 'read',

  // Confluence — Write
  confluence_page_create: 'write',
  confluence_page_update: 'write',
  confluence_comment_create: 'write',
  confluence_labels_manage: 'write',

  // Confluence — Destructive
  confluence_page_delete: 'destructive',

  // Platform — Read
  myself: 'read',
  server_info: 'read',

  // Issues — Remote Links
  issue_remote_links: 'write',

  // System
  confirm_operation: 'read', // Always allowed
};

export function getToolTier(toolName: string): Tier {
  return TOOL_TIERS[toolName] ?? 'write';
}

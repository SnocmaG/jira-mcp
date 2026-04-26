# jira-mcp

MCP server for Atlassian Jira Cloud, Jira Software, and Jira Service Management. Designed for use with Claude Code or any MCP-compatible client.

Supports issues, agile boards/sprints/backlog, JSM service desks, projects, users, bulk operations, filters, Confluence pages and search, and platform/system metadata. Includes a guardrails layer (read-only mode, allow/block project lists, bulk-edit/delete caps) and an audit log.

## Install

```bash
git clone https://github.com/SnocmaG/jira-mcp.git
cd jira-mcp
npm install
npm run build
```

## Configure

Create `~/.jira-mcp/config.json`:

```json
{
  "jira": {
    "baseUrl": "https://your-tenant.atlassian.net",
    "email": "you@example.com",
    "apiToken": "YOUR_API_TOKEN"
  },
  "guardrails": {
    "readOnly": false,
    "allowDestructive": true,
    "confirmDestructive": true,
    "allowedProjects": [],
    "blockedProjects": [],
    "maxBulkEdit": 50,
    "maxBulkDelete": 25
  },
  "cache": {
    "defaultTtlMs": 900000,
    "warmupOnStart": true
  },
  "audit": {
    "enabled": true,
    "filePath": "~/.jira-mcp/audit.jsonl"
  }
}
```

Generate an Atlassian API token at https://id.atlassian.com/manage-profile/security/api-tokens.

Environment variables override values from the config file:

- `JIRA_BASE_URL`
- `JIRA_EMAIL`
- `JIRA_API_TOKEN`

## Register with Claude Code

```bash
claude mcp add jira node /absolute/path/to/jira-mcp/dist/index.js
```

Verify with `claude mcp list` -- the `jira` entry should report connected. Restart Claude Code after registering.

## Guardrails

- `readOnly` -- block all write tools.
- `allowDestructive` -- master switch for delete operations.
- `confirmDestructive` -- require an explicit confirmation token before destructive operations execute.
- `allowedProjects` / `blockedProjects` -- project key allow/block lists.
- `maxBulkEdit` / `maxBulkDelete` -- caps for bulk endpoints.

## Audit log

When `audit.enabled` is true, every tool call writes a JSON line to `audit.filePath` (default `~/.jira-mcp/audit.jsonl`) with timestamp, tool name, args, and outcome. Useful for reviewing what an agent did against your Jira tenant.

## License

MIT

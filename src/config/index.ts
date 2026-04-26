import { readFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { AppConfigSchema, type AppConfig } from './schema.js';

const CONFIG_PATH = join(homedir(), '.jira-mcp', 'config.json');

function expandHome(p: string): string {
  return p.startsWith('~') ? join(homedir(), p.slice(1)) : p;
}

export function loadConfig(): AppConfig {
  let fileConfig: Record<string, unknown> = {};

  if (existsSync(CONFIG_PATH)) {
    const raw = readFileSync(CONFIG_PATH, 'utf-8');
    fileConfig = JSON.parse(raw);
  }

  // Env vars override file values
  const jira = (fileConfig.jira as Record<string, unknown>) ?? {};
  if (process.env.JIRA_BASE_URL) jira.baseUrl = process.env.JIRA_BASE_URL;
  if (process.env.JIRA_EMAIL) jira.email = process.env.JIRA_EMAIL;
  if (process.env.JIRA_API_TOKEN) jira.apiToken = process.env.JIRA_API_TOKEN;
  fileConfig.jira = jira;

  const config = AppConfigSchema.parse(fileConfig);

  // Expand ~ in audit path
  config.audit.filePath = expandHome(config.audit.filePath);

  return config;
}

export { type AppConfig } from './schema.js';

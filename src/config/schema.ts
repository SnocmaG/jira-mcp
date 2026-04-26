import { z } from 'zod';

export const JiraConfigSchema = z.object({
  baseUrl: z.string().url(),
  email: z.string().email(),
  apiToken: z.string().min(1),
});

export const GuardrailsSchema = z.object({
  readOnly: z.boolean().default(false),
  allowDestructive: z.boolean().default(true),
  confirmDestructive: z.boolean().default(true),
  allowedProjects: z.array(z.string()).default([]),
  blockedProjects: z.array(z.string()).default([]),
  maxBulkEdit: z.number().int().positive().default(50),
  maxBulkDelete: z.number().int().positive().default(25),
});

export const CacheConfigSchema = z.object({
  defaultTtlMs: z.number().int().positive().default(900_000),
  warmupOnStart: z.boolean().default(true),
});

export const AuditConfigSchema = z.object({
  enabled: z.boolean().default(true),
  filePath: z.string().default('~/.jira-mcp/audit.jsonl'),
});

export const AppConfigSchema = z.object({
  jira: JiraConfigSchema,
  guardrails: GuardrailsSchema.default({}),
  cache: CacheConfigSchema.default({}),
  audit: AuditConfigSchema.default({}),
});

export type JiraConfig = z.infer<typeof JiraConfigSchema>;
export type Guardrails = z.infer<typeof GuardrailsSchema>;
export type CacheConfig = z.infer<typeof CacheConfigSchema>;
export type AuditConfig = z.infer<typeof AuditConfigSchema>;
export type AppConfig = z.infer<typeof AppConfigSchema>;

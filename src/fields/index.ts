import type { JiraClient } from '../client/index.js';
import type { MetadataCache } from '../cache/index.js';
import { logger } from '../utils/logger.js';

interface FieldInfo {
  id: string;
  name: string;
  custom: boolean;
}

export class FieldResolver {
  private nameToId = new Map<string, string>();
  private idToName = new Map<string, string>();
  private loaded = false;

  constructor(private client: JiraClient, private cache: MetadataCache) {}

  async warmup(): Promise<void> {
    await this.loadFields();
  }

  private async loadFields(): Promise<void> {
    const cacheKey = 'all-fields';
    let fields = this.cache.fields.get(cacheKey) as FieldInfo[] | undefined;

    if (!fields) {
      fields = await this.client.fields.list();
      this.cache.fields.set(cacheKey, fields);
    }

    this.nameToId.clear();
    this.idToName.clear();

    for (const f of fields) {
      const lower = f.name.toLowerCase();
      this.nameToId.set(lower, f.id);
      this.idToName.set(f.id, f.name);
    }
    this.loaded = true;
    logger.info('Field resolver loaded', { count: fields.length });
  }

  async resolve(friendlyName: string): Promise<string> {
    if (!this.loaded) await this.loadFields();

    // If it's already a field ID (starts with customfield_ or is a known system field)
    if (friendlyName.startsWith('customfield_') || this.idToName.has(friendlyName)) {
      return friendlyName;
    }

    const lower = friendlyName.toLowerCase();
    const id = this.nameToId.get(lower);
    if (id) return id;

    // Try with underscores replaced by spaces (e.g. story_points → story points)
    const withSpaces = lower.replace(/_/g, ' ');
    if (withSpaces !== lower) {
      const spaceId = this.nameToId.get(withSpaces);
      if (spaceId) return spaceId;
    }

    // Try partial match
    for (const [name, fid] of this.nameToId) {
      if (name.includes(lower) || name.includes(withSpaces)) return fid;
    }

    // Return as-is (might be a system field like 'summary', 'description')
    return friendlyName;
  }

  async resolveFields(fields: Record<string, unknown>): Promise<Record<string, unknown>> {
    const resolved: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(fields)) {
      const resolvedKey = await this.resolve(key);
      resolved[resolvedKey] = value;
    }
    return resolved;
  }

  getName(fieldId: string): string {
    return this.idToName.get(fieldId) ?? fieldId;
  }

  invalidate(): void {
    this.cache.fields.clear();
    this.loaded = false;
  }
}

export { ScreenValidator } from './screen-validator.js';
export { htmlToMarkdown } from './adf-to-markdown.js';
export { markdownToAdf } from './markdown-to-adf.js';

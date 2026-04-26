import type { JiraClient } from '../client/index.js';
import type { MetadataCache } from '../cache/index.js';

export interface ProjectCapabilities {
  isNextGen: boolean;
  hasComponents: boolean;
  hasVersions: boolean;
  issueTypes: Array<{ id: string; name: string }>;
}

export class ScreenValidator {
  constructor(private client: JiraClient, private cache: MetadataCache) {}

  async getProjectCapabilities(projectKey: string): Promise<ProjectCapabilities> {
    const cacheKey = `caps:${projectKey}`;
    const cached = this.cache.projectMeta.get(cacheKey) as ProjectCapabilities | undefined;
    if (cached) return cached;

    const meta = await this.client.projects.getIssueTypes(projectKey);
    const issueTypes = (meta.values ?? meta.issueTypes ?? meta) as Array<{ id: string; name: string }>;

    // Check if project has components/versions by checking first issue type fields
    let hasComponents = false;
    let hasVersions = false;

    if (issueTypes.length > 0) {
      try {
        const typeFields = await this.client.projects.getIssueTypeFields(projectKey, issueTypes[0].id);
        const fieldValues = typeFields.values ?? typeFields.fields ?? typeFields;
        const fieldList = Array.isArray(fieldValues)
          ? fieldValues
          : Object.values(fieldValues);

        for (const f of fieldList as Array<{ fieldId?: string; key?: string }>) {
          const fid = f.fieldId ?? f.key ?? '';
          if (fid === 'components') hasComponents = true;
          if (fid === 'fixVersions' || fid === 'versions') hasVersions = true;
        }
      } catch {
        // If createmeta fails, assume classic project with all fields
        hasComponents = true;
        hasVersions = true;
      }
    }

    // Next-gen projects typically lack components and versions in createmeta
    const isNextGen = !hasComponents && !hasVersions;

    const result: ProjectCapabilities = { isNextGen, hasComponents, hasVersions, issueTypes };
    this.cache.projectMeta.set(cacheKey, result);
    return result;
  }

  async validateFieldsOnScreen(
    projectKey: string,
    issueTypeId: string,
    fieldIds: string[],
  ): Promise<{ valid: string[]; invalid: string[] }> {
    try {
      const typeFields = await this.client.projects.getIssueTypeFields(projectKey, issueTypeId);
      const fieldValues = typeFields.values ?? typeFields.fields ?? typeFields;
      const availableFields = new Set(
        (Array.isArray(fieldValues) ? fieldValues : Object.values(fieldValues))
          .map((f: { fieldId?: string; key?: string }) => f.fieldId ?? f.key)
      );

      const valid: string[] = [];
      const invalid: string[] = [];
      for (const id of fieldIds) {
        if (availableFields.has(id)) valid.push(id);
        else invalid.push(id);
      }
      return { valid, invalid };
    } catch {
      // If validation fails, assume all valid
      return { valid: fieldIds, invalid: [] };
    }
  }
}

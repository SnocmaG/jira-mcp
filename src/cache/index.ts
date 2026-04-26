import { TtlMap } from './store.js';
import type { CacheConfig } from '../config/schema.js';

export class MetadataCache {
  public readonly fields: TtlMap<unknown>;
  public readonly projectMeta: TtlMap<unknown>;
  public readonly issueTypes: TtlMap<unknown>;

  constructor(config: CacheConfig) {
    const ttl = config.defaultTtlMs;
    this.fields = new TtlMap(ttl);
    this.projectMeta = new TtlMap(ttl);
    this.issueTypes = new TtlMap(ttl);
  }

  invalidateAll(): void {
    this.fields.clear();
    this.projectMeta.clear();
    this.issueTypes.clear();
  }
}

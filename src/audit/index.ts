import { appendFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import type { AuditConfig } from '../config/schema.js';

interface AuditEntry {
  timestamp: string;
  tool: string;
  tier: string;
  args: Record<string, unknown>;
  result: 'success' | 'error' | 'blocked' | 'pending_confirmation';
  error?: string;
  durationMs?: number;
}

export class AuditLogger {
  private enabled: boolean;
  private filePath: string;

  constructor(config: AuditConfig) {
    this.enabled = config.enabled;
    this.filePath = config.filePath;

    if (this.enabled) {
      const dir = dirname(this.filePath);
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
      }
    }
  }

  log(entry: AuditEntry): void {
    if (!this.enabled) return;
    try {
      appendFileSync(this.filePath, JSON.stringify(entry) + '\n');
    } catch {
      // Silently fail - audit should not break operations
    }
  }
}

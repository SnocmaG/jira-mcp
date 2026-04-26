import { v4 as uuidv4 } from 'uuid';

interface PendingOperation {
  token: string;
  toolName: string;
  args: Record<string, unknown>;
  summary: string;
  createdAt: number;
}

const TTL_MS = 60_000; // 60 seconds

export class ConfirmationStore {
  private pending = new Map<string, PendingOperation>();

  create(toolName: string, args: Record<string, unknown>, summary: string): string {
    this.cleanup();
    const token = uuidv4();
    this.pending.set(token, { token, toolName, args, summary, createdAt: Date.now() });
    return token;
  }

  validate(token: string): PendingOperation | null {
    this.cleanup();
    const op = this.pending.get(token);
    if (!op) return null;
    this.pending.delete(token);
    return op;
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [token, op] of this.pending) {
      if (now - op.createdAt > TTL_MS) {
        this.pending.delete(token);
      }
    }
  }
}

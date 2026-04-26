import { AxiosError } from 'axios';
import { JiraMcpError } from './index.js';

export function normalizeError(err: unknown): JiraMcpError {
  if (err instanceof JiraMcpError) return err;

  if (err instanceof AxiosError) {
    const status = err.response?.status;
    const data = err.response?.data as Record<string, unknown> | undefined;

    // Jira returns errors in various shapes
    let message = err.message;
    if (data) {
      if (typeof data.message === 'string') {
        message = data.message;
      } else if (Array.isArray(data.errorMessages) && data.errorMessages.length > 0) {
        message = (data.errorMessages as string[]).join('; ');
      } else if (data.errors && typeof data.errors === 'object') {
        const errs = data.errors as Record<string, string>;
        message = Object.entries(errs).map(([k, v]) => `${k}: ${v}`).join('; ');
      }
    }

    const code = status === 401 ? 'AUTH_ERROR'
      : status === 403 ? 'FORBIDDEN'
      : status === 404 ? 'NOT_FOUND'
      : status === 429 ? 'RATE_LIMITED'
      : `JIRA_HTTP_${status ?? 'UNKNOWN'}`;

    return new JiraMcpError(message, code, status, data);
  }

  if (err instanceof Error) {
    return new JiraMcpError(err.message, 'UNKNOWN_ERROR');
  }

  return new JiraMcpError(String(err), 'UNKNOWN_ERROR');
}

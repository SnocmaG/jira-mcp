export class JiraMcpError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode?: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'JiraMcpError';
  }
}

export class PolicyError extends JiraMcpError {
  constructor(message: string) {
    super(message, 'POLICY_VIOLATION');
    this.name = 'PolicyError';
  }
}

export class ConfigError extends JiraMcpError {
  constructor(message: string) {
    super(message, 'CONFIG_ERROR');
    this.name = 'ConfigError';
  }
}

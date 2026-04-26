export function escapeJqlValue(value: string): string {
  // Wrap in quotes and escape internal quotes/backslashes
  return '"' + value.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
}

export function extractProjectKey(issueKey: string): string {
  const match = issueKey.match(/^([A-Z][A-Z0-9_]+)-\d+$/);
  if (!match) throw new Error(`Invalid issue key: ${issueKey}`);
  return match[1];
}

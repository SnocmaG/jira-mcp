/**
 * Converts Jira's renderedFields HTML to simplified markdown.
 * We request renderedFields in issue_get and Jira returns HTML.
 * This strips it to readable markdown.
 */

export function htmlToMarkdown(html: string): string {
  if (!html) return '';

  let md = html;

  // Headings
  md = md.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h[1-6]>/gi, (_m, level, content) => {
    return '\n' + '#'.repeat(Number(level)) + ' ' + stripTags(content).trim() + '\n';
  });

  // Bold
  md = md.replace(/<(strong|b)>([\s\S]*?)<\/\1>/gi, '**$2**');

  // Italic
  md = md.replace(/<(em|i)>([\s\S]*?)<\/\1>/gi, '*$2*');

  // Code blocks
  md = md.replace(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/gi, '\n```\n$1\n```\n');

  // Inline code
  md = md.replace(/<code>([\s\S]*?)<\/code>/gi, '`$1`');

  // Links
  md = md.replace(/<a[^>]+href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)');

  // Unordered lists
  md = md.replace(/<ul[^>]*>([\s\S]*?)<\/ul>/gi, (_m, content) => {
    return content.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n');
  });

  // Ordered lists
  let counter = 0;
  md = md.replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (_m, content) => {
    counter = 0;
    return content.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, () => {
      counter++;
      return `${counter}. ` + stripTags(arguments[1] || '').trim() + '\n';
    });
  });
  // Simpler list item handling
  md = md.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n');

  // Line breaks
  md = md.replace(/<br\s*\/?>/gi, '\n');

  // Paragraphs
  md = md.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, '$1\n\n');

  // Blockquotes
  md = md.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_m, content) => {
    return content.split('\n').map((l: string) => '> ' + l).join('\n') + '\n';
  });

  // Tables - simplified conversion
  md = md.replace(/<table[^>]*>([\s\S]*?)<\/table>/gi, (_m, content) => {
    const rows: string[] = [];
    const rowMatches = content.match(/<tr[^>]*>([\s\S]*?)<\/tr>/gi) || [];
    for (const row of rowMatches) {
      const cells = (row.match(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi) || [])
        .map((c: string) => stripTags(c).trim());
      rows.push('| ' + cells.join(' | ') + ' |');
    }
    if (rows.length > 0) {
      // Add separator after header row
      const headerCells = rows[0].split('|').filter(Boolean);
      const separator = '|' + headerCells.map(() => '---').join('|') + '|';
      rows.splice(1, 0, separator);
    }
    return '\n' + rows.join('\n') + '\n';
  });

  // Mentions
  md = md.replace(/<span[^>]*data-account-id="[^"]*"[^>]*>@([^<]+)<\/span>/gi, '@$1');

  // Strip remaining tags
  md = stripTags(md);

  // Decode entities
  md = md.replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');

  // Normalize whitespace
  md = md.replace(/\n{3,}/g, '\n\n').trim();

  return md;
}

function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, '');
}

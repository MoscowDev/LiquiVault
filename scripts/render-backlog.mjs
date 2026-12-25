import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const issues = JSON.parse(readFileSync(resolve(root, 'docs/archive/wave/published.json'), 'utf8'));
const drafts = JSON.parse(readFileSync(resolve(root, 'docs/archive/wave/issues.json'), 'utf8'));
let text = '# Archived contributor backlog\n\nThese issue links preserve the original repositories and publication dates. See the [current roadmap](../../ROADMAP.md) for new work.\n';
for (const repository of [...new Set(issues.map(issue => issue.repository))]) {
  text += `\n## ${repository}\n\n`;
  text += issues.filter(issue => issue.repository === repository).map(issue => {
    const draft = drafts.find(item => item.repository === issue.repository && item.key === issue.key);
    return `- [#${issue.number}: ${issue.title}](${issue.url}) — ${draft?.progressStatus ?? 'Review current issue status'}.\n`;
  }).join('');
}
text += '\nThe [original descriptions](issues.json) and [publication record](published.json) preserve earlier issue text and URLs. Use the [unified issue tracker](https://github.com/MoscowDev/LiquiVault/issues) for new work.\n';
writeFileSync(resolve(root, 'docs/archive/wave/README.md'), text);
console.log(`Rendered ${issues.length} published contributor issues.`);

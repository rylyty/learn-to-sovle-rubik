// Writes docs/cau-tieng-viet.md, the list the parent reads before recording.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { SPOKEN_GROUPS } from '../js/content/text.vi.js';

export function sentenceTable() {
  let n = 0;
  const parts = SPOKEN_GROUPS.map(({ title, sentences }) =>
    `## ${title}\n\n| Số | Câu |\n|---|---|\n${Object.values(sentences).map(s => `| ${++n} | ${s} |`).join('\n')}\n`);
  return `# Các câu tiếng Việt cần thu âm (${n} câu)\n\n${parts.join('\n')}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await writeFile(new URL('../docs/cau-tieng-viet.md', import.meta.url), sentenceTable());
}

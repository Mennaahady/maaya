import axe from 'axe-core';

/**
 * Run the axe accessibility checks on what is on the page and fail with a readable list. jsdom has no layout
 * or colours, so colour contrast cannot be checked here: that stays a manual check (docs/QA_CHECKLIST.md).
 */
export async function expectNoViolations(root: Element = document.body, rules: Record<string, { enabled: boolean }> = {}) {
  const results = await axe.run(root, { rules: { 'color-contrast': { enabled: false }, ...rules } });
  const summary = results.violations.map(violation => {
    const where = violation.nodes.slice(0, 3).map(node => `   ${node.html.slice(0, 140)}`).join('\n');
    return `${violation.id} (${violation.impact}): ${violation.help}\n${where}`;
  });
  if (summary.length > 0) throw new Error(`${summary.length} accessibility problem(s):\n${summary.join('\n')}`);
}

/**
 * Change detection for the official pages the steps are built on. It saves the readable text of each page and,
 * on the next run, says which pages differ. It never edits a procedure, a check date or a review-by day: only a
 * person who has read the changed page does that.
 */

/** A page with less text than this is an empty shell (the portal serves 33 characters before its script runs), not a page we read. */
export const MIN_READABLE = 80;

export type Saved = { text: string; readAt: string; /** Saved by the first run, never compared with a person's reading. */ baseline: boolean };

export type PageResult = { url: string; ok: true; text: string } | { url: string; ok: false; error: string };

export type Status = 'new' | 'same' | 'changed' | 'unreadable';

export type Comparison = {
  url: string;
  status: Status;
  added: string[];
  removed: string[];
  reason?: string;
  againstBaseline?: boolean;
};

/** Lines that change on their own and say nothing about the rules: a bare number, a clock, a visitor counter. */
const VOLATILE = [/^[\d\s.,:/+\-٠-٩]+$/, /^\d{1,2}:\d{2}/, /عدد الزوار|visitors/i, /^كلمة (الوزير|رئيس الهيئة)$/];

/** Everything from this line on is a list of other pages, which grows without the page itself changing. */
const CUT_FROM = ['خدمات مشابهة'];

/** Make page text comparable: one space between words, one copy of each line, nothing that moves by itself. */
export function cleanText(raw: string): string {
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const line of raw.replace(/[​-‏‪-‮﻿]/g, '').split('\n')) {
    const text = line.replace(/\s+/g, ' ').trim();
    if (CUT_FROM.includes(text)) break;
    if (!text || seen.has(text)) continue;
    if (text.length < 60 && VOLATILE.some(pattern => pattern.test(text))) continue;
    seen.add(text);
    lines.push(text);
  }
  return lines.join('\n');
}

/** The lines two readings of the same page both have. A line that appears on one visit and not the next says nothing about the page. */
export function commonLines(first: string, second: string): string {
  const both = new Set(second.split(String.fromCharCode(10)));
  return first.split(String.fromCharCode(10)).filter(line => both.has(line)).join(String.fromCharCode(10));
}

export function lineChanges(before: string, after: string): { added: string[]; removed: string[] } {
  const was = new Set(before.split('\n'));
  const now = new Set(after.split('\n'));
  return { added: [...now].filter(line => !was.has(line)), removed: [...was].filter(line => !now.has(line)) };
}

/** The page a site shows to a program it does not trust. Its text is not the page we meant to read. */
const BOT_CHECK = /just a moment|not a robot|checking your browser|attention required|verify you are human|access denied/i;

export function compareToSaved(saved: Saved | undefined, result: PageResult): Comparison {
  const none = { added: [], removed: [] };
  if (!result.ok) return { url: result.url, status: 'unreadable', ...none, reason: result.error };
  if (result.text.length < MIN_READABLE) return { url: result.url, status: 'unreadable', ...none, reason: 'empty page' };
  if (result.text.length < 2000 && BOT_CHECK.test(result.text.slice(0, 600))) return { url: result.url, status: 'unreadable', ...none, reason: 'blocked by a bot check' };
  if (!saved) return { url: result.url, status: 'new', ...none };
  if (saved.text === result.text) return { url: result.url, status: 'same', ...none };
  return { url: result.url, status: 'changed', ...lineChanges(saved.text, result.text), againstBaseline: saved.baseline };
}

export function renderReport(items: Comparison[]): string {
  const count = (status: Status) => items.filter(item => item.status === status).length;
  const out: string[] = [];
  const changed = items.filter(item => item.status === 'changed');
  const unreadable = items.filter(item => item.status === 'unreadable');
  for (const item of changed) {
    out.push(`CHANGED ${item.url}${item.againstBaseline ? ' (against the first saved copy, not a person’s reading)' : ''}`);
    for (const line of item.removed) out.push(`  - ${line}`);
    for (const line of item.added) out.push(`  + ${line}`);
    out.push('');
  }
  if (unreadable.length) {
    out.push('Pages that could not be read, so nothing is known about them:');
    for (const item of unreadable) out.push(`  ${item.url} (${item.reason})`);
    out.push('');
  }
  out.push(`Changed: ${changed.length}. Unchanged: ${count('same')}. New: ${count('new')}. Could not read: ${unreadable.length}.`);
  if (!changed.length && !unreadable.length) out.push('No page changed and every page was read.');
  return out.join('\n');
}

/**
 * The same result as a file a reviewer can work through, one box for each changed page. A page that could not be
 * read is an error, never a sign of change. Writing this file changes no guide, date or saved copy.
 */
export function renderReview(items: Comparison[], date: string): string {
  const changed = items.filter(item => item.status === 'changed');
  const unreadable = items.filter(item => item.status === 'unreadable');
  const out = [`# Source review ${date}`, '', 'Reviewer: ', '', 'A person reads each page, then decides. Nothing in this file has changed the app. See docs/prelaunch/RUNBOOK.md.', ''];
  out.push('## Errors: pages that could not be read', '');
  if (unreadable.length) out.push('This is not evidence that the page changed, or that it stayed the same. Open it yourself.', '', ...unreadable.map(item => `- [ ] ${item.url} — ${item.reason}`));
  else out.push('None.');
  out.push('', '## Changed', '');
  if (!changed.length) out.push('None.');
  for (const item of changed) {
    out.push(`- [ ] ${item.url}${item.againstBaseline ? ' (compared with the first saved copy, not a person’s reading)' : ''}`, '', '```diff', ...item.removed.map(line => `- ${line}`), ...item.added.map(line => `+ ${line}`), '```', '');
  }
  out.push('', `Pages unchanged: ${items.filter(item => item.status === 'same').length}. New: ${items.filter(item => item.status === 'new').length}.`);
  return `${out.join('\n')}\n`;
}

/** 2 when a page could not be read, 1 when a page changed, 0 when every page was read and none changed. */
export const reviewExit = (items: Comparison[]) => (items.some(item => item.status === 'unreadable') ? 2 : items.some(item => item.status === 'changed') ? 1 : 0);

import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { catalog } from '@/knowledge/procedures/catalog';
import { buildKnowledge } from '@/knowledge/sources/knowledge';
import { answerQuestion, checkAnswer, NOT_COVERED_MARK } from './answer';
import { LOOP_TOOLS, OPEN_MAX, runAgent, type Turn } from './loop';
import { buildLoopSystem, buildPrompt } from './prompts';

/** What a model might send that it should not. Each must end in something safe to show, or nothing. */
const knowledge = buildKnowledge(catalog, new Date('2026-12-17T10:00:00Z'));
const everyone = knowledge.passages.find(passage => passage.audiences.length === 3)!;
const base = { question: 'what do I need', language: 'en' as const, audience: null, knowledge, catalog };
const say = (text: string) => ({ stop_reason: 'end_turn', content: [{ type: 'text', text, citations: null }] }) as unknown as Anthropic.Message;
const open = { stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't1', name: 'open_service', input: { id: everyone.procedureId } }] } as unknown as Anthropic.Message;

describe('a model that says it has nothing, in its own way', () => {
  it.each([`${NOT_COVERED_MARK}.`, `**${NOT_COVERED_MARK}**`, `"${NOT_COVERED_MARK}"`, `I could not find this. ${NOT_COVERED_MARK}`])('reads %s as not covered, in the agent', async text => {
    const replies = [open, say(text)];
    const turn: Turn = async () => replies.shift()!;
    expect(await runAgent({ ...base, turn })).toEqual({ kind: 'not-covered' });
  });

  it('reads it the same way in the one-step answer, instead of showing unrelated steps', async () => {
    const complete = async () => ({ text: `${NOT_COVERED_MARK}.`, refused: false });
    expect(await answerQuestion({ ...base, question: 'renew my driving licence', complete })).toEqual({ kind: 'not-covered' });
  });

  it('never shows the marker inside an answer', () => {
    expect(checkAnswer(`It costs ten pounds [s1]. ${NOT_COVERED_MARK} [s1].`, ['s1'])).toEqual({ ok: false, reason: 'marker' });
  });
});

describe('what reaches the reader', () => {
  it('drops the bold marks a model adds, since the page shows plain text', () => {
    expect(checkAnswer('**Bring** your ID card [s1].', ['s1'])).toEqual({ ok: true, text: 'Bring your ID card [s1].', cited: ['s1'] });
  });
});

describe('what the agent is told', () => {
  const sent = async (audience: 'egyptian' | 'expat' | 'tourist' | null) => {
    let content = '';
    const turn: Turn = async request => { content = String(request.messages[0].content); return say(NOT_COVERED_MARK); };
    await runAgent({ ...base, audience, turn });
    return content;
  };

  it('says who is asking, so it opens the service meant for them', async () => {
    expect(await sent('expat')).toContain('a foreigner living in Egypt');
    expect(await sent('tourist')).toContain('a tourist');
    expect(await sent('egyptian')).toContain('an Egyptian');
    expect(await sent(null)).toBe('Question: what do I need');
  });

  it('says in the tool itself how many services one question may open', () => {
    expect(LOOP_TOOLS.find(tool => tool.name === 'open_service')!.description).toContain(`at most ${OPEN_MAX}`);
  });
});

describe('lines the model ends without a full stop', () => {
  // Seen in an Arabic passport answer: the page splits on full stops, so those lines ran into one another.
  it('gets one after the source mark, so each stays its own sentence on the page', () => {
    expect(checkAnswer('Bring your ID [s1]\nIt costs ten pounds [s1]', ['s1'])).toEqual({ ok: true, text: 'Bring your ID [s1].\nIt costs ten pounds [s1].', cited: ['s1'] });
  });

  it('leaves a sentence that already has one, before or after the mark', () => {
    const text = 'Bring your ID. [s1]\nIt costs ten pounds [s1].';
    expect(checkAnswer(text, ['s1'])).toEqual({ ok: true, text, cited: ['s1'] });
  });
});

describe('rules both answering prompts carry, each from a fault seen in real answers', () => {
  const prompts = { agent: buildLoopSystem('ar', []), oneStep: buildPrompt('q', 'ar', [], {}).system };
  it.each(Object.entries(prompts))('%s keeps conditions, is short, assumes no gender and leaves out noise', (_, system) => {
    expect(system).toContain('Keep every condition and exception');
    expect(system).toContain('never leave out a paper the person must bring');
    expect(system).toContain('do not mention passages or sources');
    expect(system).toContain('no greeting, congratulations or condolences');
    expect(system).toContain('only where a passage lists it as not established');
    expect(system).toContain('Do not mix in English words');
    // It led to advice the source does not give, under that source\'s name.
    expect(system).not.toContain('what to say');
    expect(system).toContain('Do not assume the reader is a man or a woman');
    expect(system).toContain('In an emergency');
    expect(system).toContain('only when most readers would not know it');
    expect(system).toContain('answer only part of the question');
    expect(system).not.toContain('explain any official word');
  });
});

describe('an answer in the wrong language', () => {
  // Seen from the real model: twelve English questions were answered in Arabic.
  it('is thrown away, whichever way round', () => {
    expect(checkAnswer('روح المكتب ومعاك البطاقة [s1].', ['s1'], 'en')).toEqual({ ok: false, reason: 'wrong-language' });
    expect(checkAnswer('Go to the office with your card [s1].', ['s1'], 'ar')).toEqual({ ok: false, reason: 'wrong-language' });
  });

  it('keeps names, numbers and addresses written the other way', () => {
    expect(checkAnswer('Open the service "بدل فاقد" on the portal [s1]. Call ١٢٣ [s1].', ['s1'], 'en').ok).toBe(true);
    expect(checkAnswer('ابعت على Contact-us@iscore.com.eg أو كلم I-Score على 16262 [s1].', ['s1'], 'ar').ok).toBe(true);
  });

  it('keeps the Arabic writing rules out of an English prompt, where they pulled the model into Arabic', () => {
    for (const system of [buildLoopSystem('en', []), buildPrompt('q', 'en', [], {}).system]) {
      expect(system).not.toContain('masculine form');
      expect(system).not.toContain('mix in English');
      expect(system).not.toContain('In Egyptian Arabic use');
    }
    expect(buildLoopSystem('ar', [])).toContain('masculine form');
  });

  it('is told not to promise that something works in a case no passage covers', () => {
    for (const system of [buildLoopSystem('en', []), buildLoopSystem('ar', [])]) expect(system).toContain('unless a passage says so');
  });
});

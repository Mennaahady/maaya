import Anthropic from '@anthropic-ai/sdk';
import type { Complete } from '../answer';
import type { Turn } from '../loop';

/** The model that writes the summary. Override with MAAYA_AGENT_MODEL. */
export const DEFAULT_MODEL = 'claude-opus-5-5';
/** The small model that picks which services a question is about. Override with MAAYA_ROUTER_MODEL. */
export const DEFAULT_ROUTER_MODEL = 'claude-haiku-5-5';
/** The model that runs the agent: it opens services and answers. Override with MAAYA_LOOP_MODEL. */
export const DEFAULT_LOOP_MODEL = 'claude-haiku-5-5';

type Env = Record<string, string | undefined>;

/** One retry, not the usual two: a person is waiting. The signal stops a call that is over its time or unwanted. */
const sending = (options?: { signal: AbortSignal }) => ({ maxRetries: 1, signal: options?.signal });

/**
 * A `Complete` backed by the Claude API, or undefined when no key is set so the caller can fall back to
 * showing the sources alone. The SDK reads the key from the environment; it is never sent to the browser.
 */
export function createComplete(env: Env = process.env, client?: Anthropic): Complete | undefined {
  if (!env.ANTHROPIC_API_KEY && !client) return undefined;
  const api = client ?? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const model = env.MAAYA_AGENT_MODEL || DEFAULT_MODEL;

  return async ({ system, user }, options) => {
    const response = await api.beta.messages.create({
      model,
      max_tokens: 4000,
      system,
      messages: [{ role: 'user', content: user }],
      // A short summary of given passages needs little reasoning.
      output_config: { effort: 'low' },
      // If a safety classifier declines, the API retries on a fallback model inside the same call.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    }, sending(options));
    if (response.stop_reason === 'refusal') return { text: '', refused: true };
    // A reply cut off at the limit may be missing its citations, so it is treated as a failure.
    if (response.stop_reason === 'max_tokens') throw new Error('The reply was cut off');
    const text = response.content.flatMap(block => (block.type === 'text' ? [block.text] : [])).join('\n');
    return { text, refused: false };
  };
}

/**
 * A `Complete` for the routing step: a small model asked for a short list of ids. Undefined without a key, so
 * routing is simply off. A failure here is never shown: the question is handled as if routing did not exist.
 */
export function createRoute(env: Env = process.env, client?: Anthropic): Complete | undefined {
  if (!env.ANTHROPIC_API_KEY && !client) return undefined;
  const api = client ?? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const model = env.MAAYA_ROUTER_MODEL || DEFAULT_ROUTER_MODEL;

  return async ({ system, user }, options) => {
    // The model thinks before it replies and the thinking counts toward the limit, so the limit leaves room for both.
    const response = await api.messages.create({ model, max_tokens: 2000, output_config: { effort: 'low' }, system, messages: [{ role: 'user', content: user }] }, sending(options));
    if (response.stop_reason === 'refusal') return { text: '', refused: true };
    const text = response.content.flatMap(block => (block.type === 'text' ? [block.text] : [])).join('\n');
    return { text, refused: false };
  };
}

/**
 * One turn of the agent, backed by the Claude API. Undefined without a key, or when MAAYA_AGENT_LOOP is 0, so the
 * one-step answer runs alone. The instructions and tools are the same for every question, so they are cached.
 */
export function createAgentTurn(env: Env = process.env, client?: Anthropic): Turn | undefined {
  if (env.MAAYA_AGENT_LOOP === '0') return undefined;
  if (!env.ANTHROPIC_API_KEY && !client) return undefined;
  const api = client ?? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const model = env.MAAYA_LOOP_MODEL || DEFAULT_LOOP_MODEL;

  return ({ system, tools, messages }, options) =>
    api.messages.create({
      model,
      max_tokens: 8000,
      system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
      tools,
      messages,
    }, sending(options));
}

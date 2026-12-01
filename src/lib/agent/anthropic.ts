import Anthropic from '@anthropic-ai/sdk';
import type { Complete } from './answer';

/** The model that writes the summary. Override with MAAYA_AGENT_MODEL. */
export const DEFAULT_MODEL = 'claude-opus-5-5';

type Env = Record<string, string | undefined>;

/**
 * A `Complete` backed by the Claude API, or undefined when no key is set so the caller can fall back to
 * showing the sources alone. The SDK reads the key from the environment; it is never sent to the browser.
 */
export function createComplete(env: Env = process.env, client?: Anthropic): Complete | undefined {
  if (!env.ANTHROPIC_API_KEY && !client) return undefined;
  const api = client ?? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const model = env.MAAYA_AGENT_MODEL || DEFAULT_MODEL;

  return async ({ system, user }) => {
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
    });
    if (response.stop_reason === 'refusal') return { text: '', refused: true };
    // A reply cut off at the limit may be missing its citations, so it is treated as a failure.
    if (response.stop_reason === 'max_tokens') throw new Error('The reply was cut off');
    const text = response.content.flatMap(block => (block.type === 'text' ? [block.text] : [])).join('\n');
    return { text, refused: false };
  };
}

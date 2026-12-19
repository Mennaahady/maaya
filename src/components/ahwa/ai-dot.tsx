type AiDotProps = { state?: 'idle' | 'thinking' };

/** Meshwarmate's presence: the orange dot from the wordmark plus three sparks. Decorative; state is announced in text. */
export function AiDot({ state = 'idle' }: AiDotProps) {
  return (
    <span className="ai-dot" data-state={state} aria-hidden="true">
      <i className="ai-dot-core" />
      <svg className="ai-dot-sparks" viewBox="0 0 12 12" focusable="false">
        <path d="M1 5l1.4-2.4" />
        <path d="M5 3.2L7 1.6" />
        <path d="M7.2 6l3-1" />
      </svg>
    </span>
  );
}

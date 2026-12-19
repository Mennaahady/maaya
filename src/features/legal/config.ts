/** The date the legal texts were last written. Change it whenever a text changes. */
export const LEGAL_UPDATED = '2026-12-17';

/** True until a lawyer has signed off the texts. While true every legal page shows a draft notice. The user reported the sign-off on 6 December 2026. */
export const LEGAL_IS_DRAFT = false;

/** Bump when a change to the AI permission text means people must agree again. */
export const AI_CONSENT_VERSION = 1;

export type LegalConfig = {
  /** Who runs Ma’aya, in the words a lawyer will settle. Falls back to a visible placeholder. */
  operator: string;
  /** Where people write to. Null until it is set, and the pages say so instead of inventing one. */
  supportEmail: string | null;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function parseLegalConfig(operator: string | undefined, supportEmail: string | undefined): LegalConfig {
  const email = supportEmail?.trim() ?? '';
  return {
    operator: operator?.trim() || 'The Ma’aya founder (legal entity to be set)',
    supportEmail: EMAIL.test(email) ? email : null,
  };
}

/** Next.js only inlines NEXT_PUBLIC_ variables written out in full, so both are named literally here. */
export function legalConfig(): LegalConfig {
  return parseLegalConfig(process.env.NEXT_PUBLIC_OPERATOR_NAME, process.env.NEXT_PUBLIC_SUPPORT_EMAIL);
}

export type RemotePoaInput = { citizen: boolean; poaType: 'cases' | 'other' };

export type GuidanceResult =
  | { status: 'supported'; title: string; steps: string[]; source: { title: string; url: string; publishedDate: string; checkedAt: string } }
  | { status: 'limited'; message: string; source: { title: string; url: string; publishedDate: string; checkedAt: string } };

const source = {
  title: 'MCIT: remote general power of attorney for cases',
  url: 'https://mcit.gov.eg/ar/Media_Center/Latest_News/News/121620',
  publishedDate: '7 November 2026',
  checkedAt: '22 November 2026',
};

export function getRemotePoaGuidance(input: RemotePoaInput): GuidanceResult {
  if (!input.citizen || input.poaType !== 'cases') {
    return {
      status: 'limited',
      message: 'The source we have only covers Egyptian citizens using the remote general power of attorney for cases. We do not have enough verified information for this situation yet.',
      source,
    };
  }
  return {
    status: 'supported',
    title: 'Remote general power of attorney for cases',
    steps: [
      'Sign in to Egypt Digital and select the remote general power of attorney for cases.',
      'Enter the transaction details and pay the fee shown on the official service.',
      'Use the Digital Identity app for eligibility and intent verification, then electronic signing.',
      'Follow the official service for delivery instructions.',
    ],
    source,
  };
}

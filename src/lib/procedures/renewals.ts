import type { Procedure } from './types';

/**
 * Sources re-checked after they were first read. A source keeps its id, which carries the date of the first reading;
 * only its dates change here. Add a round for each review.
 */
export const RENEWALS = [
  {
    // 12 December 2026. Each page was either the same as the copy saved on 9 December with its numbers found on it,
    // or opened and read again (where a number is written in words, sits outside the main text, or the page blocks
    // the checker).
    checkedAt: '2026-12-12',
    reviewBy: '2027-01-11',
    ids: [
      'digital-egypt-birth-certificate-copy-2026-12-06',
      'digital-egypt-birth-certificate-first-2026-12-06',
      'digital-egypt-criminal-record-certificate-2026-12-06',
      'digital-egypt-death-certificate-2026-12-06',
      'digital-egypt-divorce-certificate-copy-2026-12-06',
      'digital-egypt-driving-fines-check-2026-12-06',
      'digital-egypt-driving-fines-pay-2026-12-06',
      'digital-egypt-driving-licence-damaged-2026-12-06',
      'digital-egypt-driving-licence-lost-2026-12-06',
      'digital-egypt-exam-seat-number-2026-12-06',
      'digital-egypt-health-insurance-family-2026-12-06',
      'digital-egypt-marriage-certificate-copy-2026-12-06',
      'digital-egypt-national-id-damaged-2026-12-06',
      'digital-egypt-national-id-lost-2026-12-06',
      'digital-egypt-notary-appointment-2026-12-06',
      'digital-egypt-numbers-2026-12-06',
      'digital-egypt-pension-poa-2026-12-06',
      'digital-egypt-pensions-view-2026-12-06',
      'digital-egypt-property-dispositions-certificate-2026-12-06',
      'digital-egypt-ration-activate-2026-12-06',
      'digital-egypt-ration-add-family-2026-12-06',
      'digital-egypt-ration-inquiry-2026-12-06',
      'digital-egypt-ration-replace-2026-12-06',
      'digital-egypt-ration-separate-self-2026-12-06',
      'digital-egypt-ration-transfer-governorate-2026-12-06',
      'digital-egypt-ration-update-citizen-data-2026-12-06',
      'digital-egypt-registered-contract-copy-2026-12-06',
      'digital-egypt-school-fees-pay-2026-12-06',
      'digital-egypt-social-insurance-number-2026-12-06',
      'digital-egypt-travel-declaration-son-2026-12-06',
      'digital-egypt-travel-declaration-wife-2026-12-06',
      'digital-egypt-vehicle-data-verify-2026-12-06',
      'digital-egypt-vehicle-fines-check-2026-12-06',
      'digital-egypt-vehicle-fines-pay-2026-12-06',
      'digital-egypt-vehicle-licence-damaged-2026-12-06',
      'digital-egypt-vehicle-licence-lost-2026-12-06',
      'digital-egypt-vehicle-licence-renew-2026-12-06',
      'digital-egypt-vehicle-sale-contract-2026-12-06',
      'digital-egypt-vehicle-sale-poa-2026-12-06',
      'eca-baggage-2026-12-01',
      'eca-passengers-2026-12-01',
      'hcww-end-contract-2026-12-03',
      'labour-job-seekers-2026-12-08',
      'mcit-remote-poa-2026-11-07',
      'moi-eres-2026-12-01',
      'moi-evisa-portal-2026-12-01',
      'moi-minor-travel-2026-12-03',
      'moi-passport-fees-2026-12-03',
      'moi-passport-loss-2026-12-07',
      'moi-passport-papers-2026-12-03',
      'moi-residence-rules-2026-12-03',
      'moi-traffic-first-licence-2026-12-03',
      'moi-traffic-transfer-2026-12-03',
      'nosi-form-six-2026-12-08',
      'scu-equivalence-guide-2026-12-03',
      'scu-equivalence-home-2026-12-03',
      'tagned-deferment-2026-12-03',
      'tagned-travel-permit-2026-12-03',
      'tansik-guide-2026-12-03',
      'te-landline-2026-12-03',
      'traffic-driving-lost-2026-12-07',
      'traffic-vehicle-lost-2026-12-07',
      'traffic-vehicle-plates-2026-12-07',
      'unhcr-registration-2026-12-03',
    ],
  },
];

export function withRenewals(procedures: Procedure[]): Procedure[] {
  const dates = new Map(RENEWALS.flatMap(round => round.ids.map(id => [id, { checkedAt: round.checkedAt, reviewBy: round.reviewBy }] as const)));
  return procedures.map(procedure => ({ ...procedure, sources: procedure.sources.map(source => ({ ...source, ...dates.get(source.id) })) }));
}

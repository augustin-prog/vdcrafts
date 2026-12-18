/**
 * Expert product-design preview only. Never import this into billing,
 * entitlement checks, quota enforcement, or checkout.
 */
const EXPERT_PERIODS = Object.freeze({
  monthly: Object.freeze({ months: 1, totalCents: 799 }),
  semiannual: Object.freeze({ months: 6, totalCents: 4494 }),
  annual: Object.freeze({ months: 12, totalCents: 8388 }),
});

// Proposed product targets, not account rights or operational limits.
// Subject to usage, rendering, storage and margin validation.
export const EXPERT_DRAFT_QUOTAS = Object.freeze({
  projects: 750,
  ai_generations_per_month: 150,
  storage_mb: 10000,
});

export function expertPricePreview(period) {
  if (!Object.hasOwn(EXPERT_PERIODS, period)) return null;
  const { months, totalCents } = EXPERT_PERIODS[period];
  const referenceCents = EXPERT_PERIODS.monthly.totalCents * months;
  return {
    months,
    totalCents,
    monthlyEquivalentCents: totalCents / months,
    savingsCents: referenceCents - totalCents,
    discountPercent: Math.round((1 - totalCents / referenceCents) * 100),
  };
}

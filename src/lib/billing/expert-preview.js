/** Validated product policy, not operational billing or entitlement rules. */
export const PREMIUM_POLICY=Object.freeze({
  name:"Premium",
  planned:true,
  quotas:null,
  videoResolution:"4k-if-viable",
  creditPolicy:Object.freeze({
    separateAIAndVideo:true,
    rollover:true,
    // Plan-specific caps and quantities depend on measured costs.
    rolloverCapsByPlan:null,
    separatePurchasedBalance:true,
    exhaustionOptions:Object.freeze(["wait","buy","change-plan"]),
    automaticPurchase:false,
  }),
  downgrade:Object.freeze({
    preserveProjects:true,
    allowFreeEditing:true,
    allowStandardExport:true,
    preventNewProjectsAboveFreeLimit:true,
    preserveExistingPaidElements:true,
    preventNewPaidFeatures:true,
  }),
});

// Paid delivery deliberately unavailable. This is only a future eligibility contract.
export const PAID_DELIVERY_ENABLED = false;
export function paidDeliveryAllowed({verifiedAdult=false,freeEntitlement=false,publisherApproved=false,siteApproved=false,cmpReady=false,consentGranted=false,nonPersonalized=false}={}) {
 return PAID_DELIVERY_ENABLED && [verifiedAdult,freeEntitlement,publisherApproved,siteApproved,cmpReady,consentGranted,nonPersonalized].every(v=>v===true);
}

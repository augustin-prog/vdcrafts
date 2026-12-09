// Keep verification decisions independent of the runtime for regression tests.
export function acceptsContactChallenge(result, allowedHosts) {
  return result?.success === true && result.action === "contact" &&
    typeof result.hostname === "string" && allowedHosts.includes(result.hostname.toLowerCase());
}

export function contactQuotaExceeded(emailDay, globalHour, globalDay) {
  return [emailDay,globalHour,globalDay].some(n => !Number.isSafeInteger(n) || n < 0) ||
    emailDay >= 5 || globalHour >= 30 || globalDay >= 100;
}

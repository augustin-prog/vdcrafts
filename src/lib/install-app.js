// Capture the browser event before React hydrates, including on deep links.
export const installScript = `(function(){
  window.addEventListener("beforeinstallprompt", function(event) {
    event.preventDefault();
    window.pwaPrompt = event;
    window.pwaAdded = false;
  });
  window.addEventListener("appinstalled", function() {
    window.pwaPrompt = null;
    window.pwaAdded = true;
  });
})();`;

export function device(nav) {
  const agent = nav.userAgent;
  if (/iPad|iPhone|iPod/.test(agent) || (/Mac/.test(nav.platform) && nav.maxTouchPoints > 1)) return "ios";
  if (/Android/.test(agent)) return "android";
  if (/Safari/.test(agent) && !/Chrom|Edg/.test(agent)) return "safari";
  return "desktop";
}

const key = "home-screen-v1:";
export function read(keyName) {
  try { return Number(localStorage.getItem(key + keyName)) || 0; }
  catch { return 0; }
}

export function record(keyName, value) {
  try { localStorage.setItem(key + keyName, String(value)); }
  catch { /* The manual button also works without storage. */ }
}

export function snooze() {
  record("later", Date.now() + 30 * 86400000);
  window.dispatchEvent(new Event("install-later"));
}

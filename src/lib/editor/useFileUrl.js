import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";

// Signed URLs are bearer credentials. Do not retain them in a global cache
// across user changes or return a previous file's URL while loading a new one.
export function useFileUrl(fileUri, fallback = "") {
  const { user, isLoadingAuth } = useAuth();
  const userId = user?.id || null;
  const [resolved, setResolved] = useState(null);

  useEffect(() => {
    if (!fileUri || isLoadingAuth) return;
    let alive = true;
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri })
      .then(res => {
        const signed = res?.signed_url || res;
        if (alive && typeof signed === "string") setResolved({ fileUri, userId, signed });
      }).catch(() => {
        if (alive) setResolved(null);
      });
    return () => { alive = false; };
  }, [fileUri, userId, isLoadingAuth]);

  if (!fileUri) return fallback;
  if (isLoadingAuth) return "";
  return resolved?.fileUri === fileUri && resolved?.userId === userId ? resolved.signed : "";
}
export default useFileUrl;

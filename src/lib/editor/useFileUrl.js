import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";

// Signed URLs are bearer credentials: scoped to the current file and session.
export function useFileImage(fileUri, fallback = "") {
  const { user, isLoadingAuth } = useAuth();
  const userId = user?.id || null;
  const [resolved, setResolved] = useState(null);
  const [retryState, setRetryState] = useState(null);
  const retryCount = retryState?.fileUri === fileUri && retryState?.userId === userId ? retryState.count : 0;
  const retryImage = () => {
    if (fileUri && retryCount === 0) setRetryState({ fileUri, userId, count: 1 });
  };
  useEffect(() => {
    if (!fileUri || isLoadingAuth) return;
    let alive = true;
    let timer;
    const load = async (retry = true) => {
      try {
        const res = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri });
        const signed = res?.signed_url || res;
        if (typeof signed !== "string" || !/^https?:\/\//i.test(signed)) throw new Error("Invalid signed URL");
        if (alive) setResolved({ fileUri, userId, signed, status: "ready", retryCount });
      } catch {
        if (!alive) return;
        if (retry) timer = setTimeout(() => load(false), 700);
        else setResolved({ fileUri, userId, signed: "", status: "error", retryCount });
      }
    };
    load();
    return () => { alive = false; clearTimeout(timer); };
  }, [fileUri, userId, isLoadingAuth, retryCount]);
  if (!fileUri) return { url: fallback || "", status: fallback ? "ready" : "error", retryCount: 0 };
  if (isLoadingAuth || resolved?.fileUri !== fileUri || resolved?.userId !== userId || resolved?.retryCount !== retryCount) return { url: "", status: "pending", retryCount };
  return { url: resolved.signed, status: resolved.status, retryCount, retryImage };
}
export function useFileUrl(fileUri, fallback = "") { return useFileImage(fileUri, fallback).url; }
export default useFileUrl;

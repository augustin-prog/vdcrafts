import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

const cache = new Map();

export function useFileUrl(fileUri, fallback = "") {
  const [url, setUrl] = useState(() => (fileUri ? cache.get(fileUri) || fallback : fallback));

  useEffect(() => {
    if (!fileUri) {
      setUrl(fallback);
      return;
    }
    if (cache.has(fileUri)) {
      setUrl(cache.get(fileUri));
      return;
    }
    let alive = true;
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri })
      .then((res) => {
        const signed = res?.signed_url || res;
        if (typeof signed === "string") {
          cache.set(fileUri, signed);
          if (alive) setUrl(signed);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [fileUri, fallback]);

  return url;
}

export default useFileUrl;
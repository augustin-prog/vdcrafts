// Optional Cloudflare edge guard (not a globally exact quota). Both bindings
// must be configured by the isolated deployment. Never derive the client key
// from arbitrary forwarded headers or use the secret share token as a key.
export function createSharedReadEdgeLimiter({clientBinding,locationBinding,resolveTrustedClientKey}={}){
  if(typeof clientBinding?.limit!=='function'||typeof locationBinding?.limit!=='function'||
    typeof resolveTrustedClientKey!=='function')throw new Error('Share rate limiter unavailable');
  return async request=>{
    // Resolve only a deployment-verified, privacy-preserving network key.
    // Missing or malformed values are a service fault, not a bypass.
    const key=await resolveTrustedClientKey(request);
    if(typeof key!=='string'||!/^[A-Za-z0-9_-]{32,128}$(?![\s\S])/.test(key))
      throw new Error('Share rate limiter unavailable');
    const global=await locationBinding.limit({key:'shared-read-all'});
    if(typeof global?.success!=='boolean')throw new Error('Share rate limiter unavailable');
    if(!global.success)return false;
    const client=await clientBinding.limit({key:'shared-read-'+key});
    if(typeof client?.success!=='boolean')throw new Error('Share rate limiter unavailable');
    return client.success;
  };
}

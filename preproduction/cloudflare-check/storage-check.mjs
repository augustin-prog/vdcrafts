// Temporary preproduction-only diagnostic. Never mount in the live application.
// No user-supplied filename, project ID, payload, URL or permissions.
import { verifySupabaseUser } from "../../src/lib/supabase-auth.server.js";
import { createSupabaseProjectReader } from "../../src/lib/supabase-project-read.server.js";

const URL_BASE = "https://rxfioomvggnjixyezfrp.supabase.co";
const BUCKET = "project-files";
const FIXTURES = Object.freeze({"test-a@example.com":"vdcrafts-preprod-fixture-a","test-b@example.com":"vdcrafts-preprod-fixture-b"});
const PIXELS = [
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC",
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNgYPgPAAEDAQAIicLsAAAAAElFTkSuQmCC",
].map(encoded=>Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)));
const unavailable = () => new Error("Storage diagnostic unavailable");

async function matches(response, bytes) {
  if (!response.ok) return false;
  const length = response.headers.get("content-length");
  if (length !== null && Number(length)!==bytes.length) {
    await response.body?.cancel();
    return false;
  }
  const data = new Uint8Array(await response.arrayBuffer());
  return data.length===bytes.length && data.every((v,i)=>v===bytes[i]);
}
// Older Storage responses can be HTTP 400 with a semantic 404 statusCode.
// A generic 400/404/500 is not enough to pass a denial test.
async function denied(response, publicRoute=false) {
  if ([401,403].includes(response.status)) return true;
  if (![400,404].includes(response.status)) {
    await response.body?.cancel();
    return false;
  }
  const b=await response.json().catch(()=>null);
  const codes=["NoSuchKey","AccessDenied","Unauthorized"];
  if(publicRoute) codes.push("NoSuchBucket");
  return codes.includes(b?.code) ||
    (String(b?.statusCode)==="404" && (b?.message==="Object not found" ||
      (publicRoute && b?.message==="Bucket not found"))) ||
    (String(b?.statusCode)==="403" && b?.error==="Unauthorized");
}

// A network POST may represent an empty body as a non-null ReadableStream.
// Accept only EOF (zero bytes); don't buffer caller content, accept a claimed
// Content-Length as proof of emptiness, or wait indefinitely for a stream.
export async function emptyBody(request) {
  const length=request.headers.get("Content-Length");
  if(length!==null && length!=="0") return false;
  if(request.body===null) return true;
  let reader,timer,complete=false;
  try {
    reader=request.body.getReader();
    const deadline=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),2000);});
    for(let i=0;i<4;i++){
      const part=await Promise.race([reader.read(),deadline]);
      if(!part) return false;
      if(part.done){complete=true;return true;}
      if(part.value?.byteLength!==0) return false;
    }
    return false;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
    if(reader && !complete) {
      // Cancellation may itself be slow; it must not block the rejection.
      try { void reader.cancel().catch(()=>{}); } catch {}
    }
  }
}

export async function storageCheck(request, env, fetchImpl=globalThis.fetch, wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))) {
  if(request.method!=="POST" || new URL(request.url).search)
    return {status:400,body:{error:"Invalid input"}};
  if(!await emptyBody(request))
    return {status:400,body:{error:"Request body must be empty"}};
  const authorization=request.headers.get("Authorization");
  if(!authorization) return {status:401,body:{error:"Authentication required"}};
  const config={url:env.SUPABASE_URL,publishableKey:env.SUPABASE_PUBLISHABLE_KEY,secretKey:env.SUPABASE_SECRET_KEY};
  if(config.url!==URL_BASE || !/^sb_publishable_[a-zA-Z0-9_-]{16,}$/.test(config.publishableKey??"") ||
      !/^sb_secret_[a-zA-Z0-9_-]{16,}$/.test(config.secretKey??""))
    return {status:503,body:{error:"Diagnostic not configured"}};

  const checks={uploaded:false,ownBytes:false,foreignExists:false,publicDenied:false,visitorDenied:false,
    directUserDenied:false,foreignDirectDenied:false,signedRead:false,foreignSignDenied:false,expiredDenied:false,cleaned:false};
  const paths=[];
  // All requests remain on the preproduction origin. Never follow redirects.
  const call=(route,{method="GET",headers={},body}={})=>fetchImpl(URL_BASE+"/storage/v1"+route,{
    method,headers,body,credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8000)
  });
  const privileged={apikey:config.secretKey};
  const publishable={apikey:config.publishableKey};
  const jwt={...publishable,Authorization:authorization};
  const objectRoute=(path)=>"/object/authenticated/"+BUCKET+"/"+path;
  const read=(path,headers)=>call(objectRoute(path),{headers});
  const sign=async(reader,id,path,expiresIn=60)=>{
    const detail=await reader.getOwnedProject(id); // deny before signing
    if(detail.id!==id || detail.content?.diagnostic!=="owner-isolation-v1" ||
       !path.startsWith("diagnostic-v1/"+id+"/")) throw unavailable();
    const res=await call("/object/sign/"+BUCKET+"/"+path,{method:"POST",
      headers:{...privileged,"Content-Type":"application/json"},body:JSON.stringify({expiresIn})});
    if(!res.ok) throw unavailable();
    const value=(await res.json()).signedURL;
    if(typeof value!=="string" || !value.startsWith("/object/sign/")) throw unavailable();
    const signed=new URL(URL_BASE+"/storage/v1"+value);
    if(signed.origin!==URL_BASE || signed.pathname!=="/storage/v1/object/sign/"+BUCKET+"/"+path ||
      signed.hash || [...signed.searchParams.keys()].join(",")!=="token" || !signed.searchParams.get("token")) throw unavailable();
    return signed.pathname.slice("/storage/v1".length)+signed.search;
  };
  let failure=503;
  try {
    const identity=await verifySupabaseUser(authorization,config,fetchImpl);
    if(!identity) return {status:401,body:{error:"Authentication required"}};
    if(!Object.hasOwn(FIXTURES,identity.email)) return {status:403,body:{error:"Access denied"}};
    const reader=await createSupabaseProjectReader(authorization,config,fetchImpl);
    if(reader.user.id!==identity.id || reader.user.email!==identity.email || reader.user.role!=="user")
      return {status:403,body:{error:"Access denied"}};
    const own=FIXTURES[identity.email], other=Object.values(FIXTURES).find(x=>x!==own);
    const detail=await reader.getOwnedProject(own);
    if(detail.id!==own || detail.content?.diagnostic!=="owner-isolation-v1") throw unavailable();
    const nonce=crypto.randomUUID();
    const ownPath="diagnostic-v1/"+own+"/"+nonce+".png";
    const otherPath="diagnostic-v1/"+other+"/"+nonce+".png";
    // Only the two generated synthetic files can be uploaded by this diagnostic.
    for(const [path,bytes] of [[ownPath,PIXELS[0]],[otherPath,PIXELS[1]]]){
      paths.push(path); // also attempt cleanup after an ambiguous network error
      const res=await call("/object/"+BUCKET+"/"+path,{method:"POST",
        headers:{...privileged,"Content-Type":"image/png","x-upsert":"false","Cache-Control":"max-age=0"},body:bytes});
      if(res.status===409){paths.pop();throw unavailable();}
      if(!res.ok) throw unavailable();
    }
    checks.uploaded=true;
    checks.ownBytes=await matches(await read(ownPath,privileged),PIXELS[0]);
    checks.foreignExists=await matches(await read(otherPath,privileged),PIXELS[1]);
    if(!checks.ownBytes || !checks.foreignExists) throw unavailable();
    checks.publicDenied=await denied(await call("/object/public/"+BUCKET+"/"+ownPath),true);
    checks.visitorDenied=await denied(await read(ownPath,publishable));
    checks.directUserDenied=await denied(await read(ownPath,jwt));
    checks.foreignDirectDenied=await denied(await read(otherPath,jwt));
    const signed=await sign(reader,own,ownPath);
    checks.signedRead=await matches(await call(signed),PIXELS[0]);
    try { await sign(reader,other,otherPath); }
    catch(error){ if(error?.status!==403 || error?.code!=="FORBIDDEN") throw error; checks.foreignSignDenied=true; }
    // Never use the short-lived URL before expiration: this avoids an existing
    // CDN cache hit. The long-lived positive read above proves the file is accessible.
    const short=await sign(reader,own,ownPath,10);
    if(short===signed) throw unavailable();
    await wait(12000);
    const expiration=await call(short);
    if(!expiration.ok && [400,401,403].includes(expiration.status)){
      const body=await expiration.json().catch(()=>null);
      checks.expiredDenied=(body?.code==="InvalidJWT" ||
        (typeof body?.message==="string" && /^(jwt expired|token (has )?expired|the token has expired)\.?$/i.test(body.message))) &&
        await matches(await read(ownPath,privileged),PIXELS[0]);
    }else{
      await expiration.body?.cancel();
    }
    failure=409;
  } catch(error) {
    failure=error?.status===401?401:error?.status===403?403:503;
  } finally {
    if(paths.length){
      try{
        const removal=await call("/object/"+BUCKET,{method:"DELETE",headers:{...privileged,"Content-Type":"application/json"},body:JSON.stringify({prefixes:paths})});
        if(removal.ok){
          // Verify each generated path is no longer retrievable with the server key.
          const results=await Promise.all(paths.map(async path=>{
            const res=await read(path,privileged);
            if(![400,404].includes(res.status)){await res.body?.cancel();return false;}
            const b=await res.json().catch(()=>null);
            return b?.code==="NoSuchKey" || (String(b?.statusCode)==="404" && b?.message==="Object not found");
          }));
          checks.cleaned=results.every(Boolean);
        }
      }catch{ /* Return cleanup failure, never leak upstream details. */ }
    }
  }
  const ok=Object.values(checks).every(Boolean);
  return {status:ok?200:failure,body:{ok,checks}};
}

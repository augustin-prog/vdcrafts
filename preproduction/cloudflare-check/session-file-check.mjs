// Isolated fixture-only diagnostic. No file names, URLs or project IDs are
// accepted from callers. The session it signs out is only the test session.
import {verifySupabaseUser} from "../../src/lib/supabase-auth.server.js";
import {assertActiveSupabaseSession} from "../../src/lib/supabase-active-session.server.js";
import {createSupabaseProjectReader} from "../../src/lib/supabase-project-read.server.js";
import {makeProjectFileReference,parseProjectFileReference} from "../../src/lib/supabase-project-file-reference.js";
import {readOwnedProjectFile} from "../../src/lib/supabase-project-file.server.js";
import {emptyBody} from "./storage-check.mjs";

const URL_BASE="https://rxfioomvggnjixyezfrp.supabase.co";
const FIXTURES=Object.freeze({"test-a@example.com":"vdcrafts-preprod-fixture-a","test-b@example.com":"vdcrafts-preprod-fixture-b"});
const PIXELS=[
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC",
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNgYPgPAAEDAQAIicLsAAAAAElFTkSuQmCC",
].map(v=>Uint8Array.from(atob(v),c=>c.charCodeAt(0)));
async function matches(response,expected){
  if(!response.ok){await response.body?.cancel();return false;}
  const bytes=new Uint8Array(await response.arrayBuffer());
  return bytes.length===expected.length&&bytes.every((v,i)=>v===expected[i]);
}
async function refusal(fn,status){
  try{const response=await fn();await response?.body?.cancel();return false;}
  catch(e){return e?.status===status;}
}
export async function sessionFileCheck(request,env,fetchImpl=globalThis.fetch){
  if(request.method!=="POST"||new URL(request.url).search||!await emptyBody(request))
    return {status:400,body:{error:"Invalid input"}};
  const auth=request.headers.get("Authorization");
  if(!auth)return {status:401,body:{error:"Authentication required"}};
  const config={url:env.SUPABASE_URL,publishableKey:env.SUPABASE_PUBLISHABLE_KEY,secretKey:env.SUPABASE_SECRET_KEY};
  if(config.url!==URL_BASE||!/^sb_publishable_[a-zA-Z0-9_-]{16,}$/.test(config.publishableKey??"")||
      !/^sb_secret_[a-zA-Z0-9_-]{16,}$/.test(config.secretKey??""))
    return {status:503,body:{error:"Diagnostic not configured"}};
  const checks={sessionActive:false,uploaded:false,ownBytes:false,privateResponse:false,foreignExists:false,
    foreignDenied:false,mismatchDenied:false,logout:false,revokedSessionDenied:false,revokedFileDenied:false,
    fileStillPresent:false,cleaned:false};
  const paths=[];
  const requestTo=(path,{method="GET",headers={},body}={})=>fetchImpl(URL_BASE+path,{
    method,headers,body,credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8000)
  });
  const privileged={apikey:config.secretKey};
  const storage=(path)=>"/storage/v1/object/authenticated/project-files/"+path;
  const readerOptions={fetchImpl,assertActiveSession:(authorization,id)=>assertActiveSupabaseSession(authorization,config,id,fetchImpl)};
  let failure=503;
  try{
    const user=await verifySupabaseUser(auth,config,fetchImpl);
    if(!user)return {status:401,body:{error:"Authentication required"}};
    if(!Object.hasOwn(FIXTURES,user.email))return {status:403,body:{error:"Access denied"}};
    const reader=await createSupabaseProjectReader(auth,config,fetchImpl);
    if(reader.user.id!==user.id||reader.user.email!==user.email||reader.user.role!=="user")
      return {status:403,body:{error:"Access denied"}};
    const own=FIXTURES[user.email],other=Object.values(FIXTURES).find(x=>x!==own);
    const project=await reader.getOwnedProject(own);
    if(project.content?.diagnostic!=="owner-isolation-v1"||project.deleted_at!==null)throw Error();
    checks.sessionActive=await assertActiveSupabaseSession(auth,config,user.id,fetchImpl);
    if(!checks.sessionActive)return {status:401,body:{ok:false,checks}};
    const nonce=crypto.randomUUID()+".png";
    const ownRef=makeProjectFileReference(own,nonce),otherRef=makeProjectFileReference(other,nonce);
    const ownPath=parseProjectFileReference(ownRef).path,otherPath=parseProjectFileReference(otherRef).path;
    for(const [path,bytes] of [[ownPath,PIXELS[0]],[otherPath,PIXELS[1]]]){
      paths.push(path);
      const r=await requestTo("/storage/v1/object/project-files/"+path,{method:"POST",
        headers:{...privileged,"Content-Type":"image/png","x-upsert":"false","Cache-Control":"max-age=0"},body:bytes});
      if(r.status===409){paths.pop();throw Error();}
      if(!r.ok)throw Error();
    }
    checks.uploaded=true;
    const r=await readOwnedProjectFile(auth,config,own,ownRef,readerOptions);
    checks.privateResponse=r.headers.get("cache-control")==="private, no-store, max-age=0"&&
      r.headers.get("cross-origin-resource-policy")==="same-origin"&&!r.headers.has("location")&&!r.headers.has("set-cookie");
    checks.ownBytes=await matches(r,PIXELS[0]);
    checks.foreignExists=await matches(await requestTo(storage(otherPath),{headers:privileged}),PIXELS[1]);
    checks.foreignDenied=await refusal(()=>readOwnedProjectFile(auth,config,other,otherRef,readerOptions),403);
    checks.mismatchDenied=await refusal(()=>readOwnedProjectFile(auth,config,own,otherRef,readerOptions),400);
    // Sign out the exact synthetic session, then retry with its old token
    // while the same object is still independently readable by service_role.
    const loggedOut=await requestTo("/auth/v1/logout?scope=local",{method:"POST",
      headers:{apikey:config.publishableKey,Authorization:auth}});
    checks.logout=loggedOut.ok;
    if(checks.logout){
      checks.revokedSessionDenied=await assertActiveSupabaseSession(auth,config,user.id,fetchImpl)===false;
      checks.revokedFileDenied=await refusal(()=>readOwnedProjectFile(auth,config,own,ownRef,readerOptions),401);
      checks.fileStillPresent=await matches(await requestTo(storage(ownPath),{headers:privileged}),PIXELS[0]);
    }
    failure=409;
  }catch(e){failure=e?.status===401?401:e?.status===403?403:503;}
  finally{
    if(paths.length){
      try{
        const r=await requestTo("/storage/v1/object/project-files",{method:"DELETE",headers:{...privileged,"Content-Type":"application/json"},body:JSON.stringify({prefixes:paths})});
        if(r.ok){
          const results=await Promise.all(paths.map(async path=>{
            const result=await requestTo(storage(path),{headers:privileged});
            if(![400,404].includes(result.status)){await result.body?.cancel();return false;}
            const b=await result.json().catch(()=>null);
            return b?.code==="NoSuchKey"||(String(b?.statusCode)==="404"&&b?.message==="Object not found");
          }));
          checks.cleaned=results.every(Boolean);
        }
      }catch{}
    }
  }
  const ok=Object.values(checks).every(Boolean);
  return {status:ok?200:failure,body:{ok,checks}};
}

// Diagnostic only, isolated preproduction. No arbitrary externally supplied
// project, owner, content or mutation. Never use as a production write API.
import { verifySupabaseUser } from "../../src/lib/supabase-auth.server.js";
import { createSupabaseProjectReader } from "../../src/lib/supabase-project-read.server.js";
import { emptyBody } from "./storage-check.mjs";

const ORIGIN="https://rxfioomvggnjixyezfrp.supabase.co";
const FIXTURES=Object.freeze({"test-a@example.com":"vdcrafts-preprod-fixture-a","test-b@example.com":"vdcrafts-preprod-fixture-b"});
const UUID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const SELECT="id,owner_id,title,content,is_sample,share_mode,deleted_at,updated_date";
const unavailable=()=>new Error("Write diagnostic unavailable");
const result=(status,body)=>({status,body});

export async function projectWriteCheck(request,env,fetchImpl=globalThis.fetch){
  if(request.method!=="POST"||new URL(request.url).search||!await emptyBody(request))
    return result(400,{error:"Invalid input"});
  const authorization=request.headers.get("Authorization");
  if(!authorization) return result(401,{error:"Authentication required"});
  const config={url:env.SUPABASE_URL,publishableKey:env.SUPABASE_PUBLISHABLE_KEY,secretKey:env.SUPABASE_SECRET_KEY};
  if(config.url!==ORIGIN || !/^sb_publishable_[a-zA-Z0-9_-]{16,}$/.test(config.publishableKey??"") ||
    !/^sb_secret_[a-zA-Z0-9_-]{16,}$/.test(config.secretKey??"")) return result(503,{error:"Diagnostic not configured"});
  const checks={created:false,saved:false,visitorWriteDenied:false,userWriteDenied:false,
    foreignWriteDenied:false,foreignIntact:false,staleWriteDenied:false,trashed:false,restored:false,cleaned:false};
  const temporary=[];
  const requestRows=async(method,params,body,headers={apikey:config.secretKey})=>{
    const url=new URL(ORIGIN+"/rest/v1/projects");
    url.search=new URLSearchParams({select:SELECT,...params}).toString();
    return fetchImpl(url.toString(),{method,headers:{...headers,Accept:"application/json",
      ...(method!=="GET"?{Prefer:"return=representation","Content-Type":"application/json"}:{})},
      body:body===undefined?undefined:JSON.stringify(body),cache:"no-store",credentials:"omit",
      redirect:"error",signal:AbortSignal.timeout(8000)});
  };
  const rows=async(...args)=>{
    const res=await requestRows(...args);
    if(!res.ok) throw unavailable();
    const data=await res.json();
    if(!Array.isArray(data)||data.length>1) throw unavailable();
    return data;
  };
  const scoped=(id,owner)=>({id:"eq."+id,owner_id:"eq."+owner,is_sample:"eq.true",share_mode:"eq.none"});
  const verifyRow=(r,id,owner)=>r?.id===id&&r.owner_id===owner&&r.is_sample===true&&
    r.share_mode==="none"&&typeof r.updated_date==="string"&&Number.isFinite(Date.parse(r.updated_date));
  const read=async(id,owner)=>{
    const data=await rows("GET",scoped(id,owner));
    if(data.length!==1||!verifyRow(data[0],id,owner))throw unavailable();
    return data[0];
  };
  // Only test-created records can be mutated, and all writes match the
  // verified owner, a single ID and a revision. The caller cannot set these.
  const patch=async(id,owner,revision,change)=>{
    if(!temporary.some(x=>x.id===id)||!Number.isFinite(Date.parse(revision)))throw unavailable();
    const next=new Date(Math.max(Date.now(),Date.parse(revision)+1)).toISOString();
    return rows("PATCH",{...scoped(id,owner),updated_date:"eq."+revision},{...change,updated_date:next});
  };
  let failure=503;
  try {
    const identity=await verifySupabaseUser(authorization,config,fetchImpl);
    if(!identity)return result(401,{error:"Authentication required"});
    if(!Object.hasOwn(FIXTURES,identity.email))return result(403,{error:"Access denied"});
    const reader=await createSupabaseProjectReader(authorization,config,fetchImpl);
    if(reader.user.id!==identity.id||reader.user.email!==identity.email||reader.user.role!=="user")
      return result(403,{error:"Access denied"});
    const fixture=await reader.getOwnedProject(FIXTURES[identity.email]);
    if(fixture.content?.diagnostic!=="owner-isolation-v1") throw unavailable();
    // Read only the fixed other test fixture to locate its verified owner.
    const otherFixture=Object.values(FIXTURES).find(x=>x!==fixture.id);
    const foreignRows=await rows("GET",{id:"eq."+otherFixture,is_sample:"eq.true",share_mode:"eq.none"});
    const foreignOwner=foreignRows[0]?.owner_id;
    if(foreignRows.length!==1||!UUID.test(foreignOwner??"")||foreignOwner===identity.id||
      !verifyRow(foreignRows[0],otherFixture,foreignOwner)||foreignRows[0].content?.diagnostic!=="owner-isolation-v1")
      throw unavailable();
    const nonce=crypto.randomUUID();
    const own="vdcrafts-preprod-write-"+nonce+"-a",foreign="vdcrafts-preprod-write-"+nonce+"-b";
    for(const [id,owner] of [[own,identity.id],[foreign,foreignOwner]]){
      const entry={id,owner};
      temporary.push(entry); // clean up even if the request outcome is ambiguous
      const res=await requestRows("POST",{}, {id,owner_id:owner,title:"Diagnostic temporaire",
        content:{diagnostic:"write-v1"},is_sample:true,share_mode:"none",page_count:1});
      if(res.status===409){temporary.pop();throw unavailable();}
      if(!res.ok)throw unavailable();
      const inserted=await res.json();
      if(!Array.isArray(inserted)||inserted.length!==1||!verifyRow(inserted[0],id,owner))throw unavailable();
    }
    const original=await read(own,identity.id);
    const other=await read(foreign,foreignOwner);
    checks.created=original.content?.diagnostic==="write-v1"&&other.content?.diagnostic==="write-v1";
    const saved=await patch(own,identity.id,original.updated_date,{title:"Diagnostic enregistré",content:{diagnostic:"write-v2"}});
    if(saved.length!==1||!verifyRow(saved[0],own,identity.id))throw unavailable();
    const current=await read(own,identity.id);
    checks.saved=current.title==="Diagnostic enregistré"&&current.content?.diagnostic==="write-v2";
    // Try direct changes only on the synthetic temporary row.
    for(const [label,headers] of [["visitorWriteDenied",{apikey:config.publishableKey}],
      ["userWriteDenied",{apikey:config.publishableKey,Authorization:authorization}]]){
      const res=await requestRows("PATCH",scoped(own,identity.id),{title:"Refus attendu"},headers);
      checks[label]=res.status===401||res.status===403;
      await res.body?.cancel();
    }
    // Same write path with the verified caller's identity, not foreignOwner.
    checks.foreignWriteDenied=(await patch(foreign,identity.id,other.updated_date,{title:"Refus attendu"})).length===0;
    checks.foreignIntact=(await read(foreign,foreignOwner)).title===other.title;
    checks.staleWriteDenied=(await patch(own,identity.id,original.updated_date,{title:"Version obsolète"})).length===0;
    const beforeTrash=await read(own,identity.id);
    const trashed=await patch(own,identity.id,beforeTrash.updated_date,{deleted_at:new Date().toISOString()});
    const inTrash=await read(own,identity.id);
    checks.trashed=trashed.length===1&&typeof inTrash.deleted_at==="string"&&
      inTrash.title==="Diagnostic enregistré"&&inTrash.content?.diagnostic==="write-v2";
    const restored=await patch(own,identity.id,inTrash.updated_date,{deleted_at:null});
    const final=await read(own,identity.id);
    checks.restored=restored.length===1&&final.deleted_at===null&&final.title==="Diagnostic enregistré"&&
      final.content?.diagnostic==="write-v2";
    failure=409;
  }catch(error){
    failure=error?.status===401?401:error?.status===403?403:503;
  }finally{
    if(temporary.length){
      const results=await Promise.all(temporary.map(async({id,owner})=>{
        try{
          await rows("DELETE",scoped(id,owner));
          return (await rows("GET",scoped(id,owner))).length===0;
        }catch{return false;}
      }));
      checks.cleaned=results.every(Boolean);
    }
  }
  const ok=Object.values(checks).every(Boolean);
  return result(ok?200:failure,{ok,checks});
}

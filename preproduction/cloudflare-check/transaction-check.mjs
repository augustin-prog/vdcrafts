// Fixed preproduction fixture-only exercise of the actual write RPC adapter.
// No caller-controlled project data or SQL. Never mount in the public app.
import {verifyActiveSupabaseSession} from "../../src/lib/supabase-active-session.server.js";
import {createSupabaseProjectReader} from "../../src/lib/supabase-project-read.server.js";
import {writeOwnedSupabaseProject} from "../../src/lib/supabase-project-write.server.js";
import {emptyBody} from "./storage-check.mjs";
const ORIGIN="https://rxfioomvggnjixyezfrp.supabase.co";
const FIXTURES=Object.freeze({"test-a@example.com":"vdcrafts-preprod-fixture-a","test-b@example.com":"vdcrafts-preprod-fixture-b"});
const UUID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const unavailable=()=>Error("Transaction diagnostic unavailable");
const result=(status,body)=>({status,body});
async function refused(fn,status,code){
  try{await fn();return false;}catch(e){if(e?.status!==status||e?.code!==code)throw e;return true;}
}
export async function transactionCheck(request,env,fetchImpl=globalThis.fetch){
  if(request.method!=="POST"||new URL(request.url).search||!await emptyBody(request))return result(400,{error:"Invalid input"});
  const authorization=request.headers.get("Authorization");
  if(!authorization)return result(401,{error:"Authentication required"});
  const config={url:env.SUPABASE_URL,publishableKey:env.SUPABASE_PUBLISHABLE_KEY,secretKey:env.SUPABASE_SECRET_KEY};
  if(config.url!==ORIGIN||!/^sb_publishable_[a-zA-Z0-9_-]{16,}$/.test(config.publishableKey??"")||!/^sb_secret_[a-zA-Z0-9_-]{16,}$/.test(config.secretKey??""))return result(503,{error:"Diagnostic not configured"});
  const checks={created:false,measured:false,contentQuotaDenied:false,saved:false,staleDenied:false,foreignDenied:false,foreignIntact:false,metadataSaved:false,trashed:false,trashDenied:false,restored:false,visitorRpcDenied:false,userRpcDenied:false,cleaned:false};
  const cleanup=[];
  const requestRows=async(method,params,body,maxRows=1)=>{
    const u=new URL(ORIGIN+"/rest/v1/projects");
    u.search=new URLSearchParams({select:"id,owner_id,title,content,content_bytes,page_count,updated_date,deleted_at,share_mode,is_sample,favorite",...params});
    const r=await fetchImpl(u.toString(),{method,headers:{apikey:config.secretKey,Accept:"application/json",...(method!=="GET"?{Prefer:"return=representation","Content-Type":"application/json"}:{})},body:body===undefined?undefined:JSON.stringify(body),cache:"no-store",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(8000)});
    if(!r.ok)throw unavailable();
    const rows=await r.json();if(!Array.isArray(rows)||rows.length>maxRows)throw unavailable();return rows;
  };
  const filter=(owner,title)=>({owner_id:"eq."+owner,title:"eq."+title,share_mode:"eq.none"});
  const find=async(owner,title)=>{
    const rows=await requestRows("GET",filter(owner,title));if(rows.length!==1||rows[0].owner_id!==owner||rows[0].title!==title||!UUID.test(rows[0].id??""))throw unavailable();
    return rows[0];
  };
  let failure=503;
  try{
    const session=await verifyActiveSupabaseSession(authorization,config,fetchImpl);
    if(!session)return result(401,{error:"Authentication required"});
    if(!Object.hasOwn(FIXTURES,session.email))return result(403,{error:"Access denied"});
    const reader=await createSupabaseProjectReader(authorization,config,fetchImpl);
    if(reader.user.id!==session.id||reader.user.email!==session.email||reader.user.role!=="user")return result(403,{error:"Access denied"});
    const own=await reader.getOwnedProject(FIXTURES[session.email]);
    if(own.deleted_at!==null||own.content?.diagnostic!=="owner-isolation-v1")throw unavailable();
    const otherId=Object.values(FIXTURES).find(x=>x!==own.id);
    const otherRows=await requestRows("GET",{id:"eq."+otherId,is_sample:"eq.true",share_mode:"eq.none"});
    const other=otherRows[0];
    if(otherRows.length!==1||other?.id!==otherId||other.content?.diagnostic!=="owner-isolation-v1"||!UUID.test(other.owner_id??"")||other.owner_id===session.id)throw unavailable();

    const prefix="vdcrafts-preprod-tx-"+crypto.randomUUID();
    const title=prefix+"-own",foreignTitle=prefix+"-foreign",quotaTitle=prefix+"-quota";
    const content={pages:[{elements:[{}],layers:[{}]}],diagnostic:"écriture-transaction"};
    const write=command=>writeOwnedSupabaseProject(authorization,config,command,fetchImpl);
    cleanup.push([session.id,title],[other.owner_id,foreignTitle],[session.id,quotaTitle]);
    const created=await write({action:"create",metadata:{title},content});
    const row=await find(session.id,title);
    checks.created=row.id===created.id&&row.deleted_at===null&&row.content?.diagnostic===content.diagnostic;
    checks.measured=row.page_count===1&&row.content_bytes===new TextEncoder().encode(JSON.stringify(content)).length;
    checks.contentQuotaDenied=await refused(()=>write({action:"create",metadata:{title:quotaTitle},content:{pages:Array.from({length:21},()=>({}))}}),403,"CONTENT_QUOTA");
    const updatedContent={pages:[{}],diagnostic:"saved"};
    const saved=await write({action:"save",id:row.id,revision:created.updated_date,content:updatedContent});
    const next=await find(session.id,title);
    checks.saved=next.content?.diagnostic==="saved"&&next.updated_date===saved.updated_date;
    checks.staleDenied=await refused(()=>write({action:"save",id:row.id,revision:created.updated_date,content:{}}),409,"STALE_REVISION");
    // Only a new synthetic foreign row is challenged, never the existing fixture.
    await requestRows("POST",{},{owner_id:other.owner_id,title:foreignTitle,content:{},content_bytes:2,is_sample:true,share_mode:"none"});
    const foreign=await find(other.owner_id,foreignTitle);
    checks.foreignDenied=await refused(()=>write({action:"save",id:foreign.id,revision:foreign.updated_date,content:{diagnostic:"must-not-write"}}),403,"FORBIDDEN");
    checks.foreignIntact=(await find(other.owner_id,foreignTitle)).updated_date===foreign.updated_date;
    const metadata=await write({action:"metadata",id:row.id,revision:saved.updated_date,metadata:{favorite:true}});
    checks.metadataSaved=(await find(session.id,title)).favorite===true;
    const trashed=await write({action:"trash",id:row.id,revision:metadata.updated_date});
    checks.trashed=typeof (await find(session.id,title)).deleted_at==="string";
    checks.trashDenied=await refused(()=>write({action:"save",id:row.id,revision:trashed.updated_date,content:{}}),403,"TRASH_STATE");
    const restored=await write({action:"restore",id:row.id,revision:trashed.updated_date});
    const final=await find(session.id,title);
    checks.restored=final.updated_date===restored.updated_date&&final.deleted_at===null&&final.content?.diagnostic==="saved";
    for(const [label,headers,suffix] of [
      ["visitorRpcDenied",{apikey:config.publishableKey},"visitor"],
      ["userRpcDenied",{apikey:config.publishableKey,Authorization:authorization},"user"]
    ]){
      const deniedTitle=prefix+"-"+suffix;cleanup.push([session.id,deniedTitle]);
      const direct=await fetchImpl(ORIGIN+"/rest/v1/rpc/vdcrafts_write_project",{
        method:"POST",headers:{...headers,"Content-Type":"application/json",Accept:"application/json"},
        body:JSON.stringify({p_user_id:session.id,p_session_id:session.sessionId,p_action:"create",p_project_id:null,p_revision:null,p_metadata:{title:deniedTitle},p_content_json:"{}"}),
        cache:"no-store",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(8000)
      });
      // Generic permission denial only: a missing RPC or server error is not proof.
      checks[label]=[401,403].includes(direct.status)&&(await direct.json().catch(()=>null))?.code==="42501";
    }
    failure=409;
  }catch(e){failure=e?.status===401?401:e?.status===403?403:503;}
  finally{
    if(cleanup.length){
      // Cloudflare Free permits only 50 external subrequests per invocation.
      // Batch exactly the generated titles by their known fixture owner.
      // Verify absence even if an unexpected share mode prevented deletion.
      const byOwner=new Map();
      for(const [owner,title] of cleanup){
        if(!byOwner.has(owner))byOwner.set(owner,[]);
        byOwner.get(owner).push(title);
      }
      checks.cleaned=true;
      for(const [owner,titles] of byOwner){
        try{
          if(!UUID.test(owner)||titles.some(t=>!/^vdcrafts-preprod-tx-[a-f0-9-]+-(own|foreign|quota|visitor|user)$/.test(t)))throw unavailable();
          const scope={owner_id:"eq."+owner,title:"in.("+titles.join(",")+")"};
          await requestRows("DELETE",{...scope,share_mode:"eq.none"},undefined,titles.length);
          if((await requestRows("GET",scope,undefined,titles.length)).length!==0)checks.cleaned=false;
        }catch{checks.cleaned=false;}
      }
    }
  }
  const ok=Object.values(checks).every(Boolean);
  return result(ok?200:failure,{ok,checks});
}

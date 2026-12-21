// Server-only. Verify the exact access token with Auth before using its
// session_id claim. The database returns a boolean, never session records.
import {assertSupabaseAuthConfig,parseSupabaseBearer,verifySupabaseUser} from "./supabase-auth.server.js";
const UUID=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$(?![\s\S])/i;
const SECRET=/^sb_secret_[a-zA-Z0-9_-]{16,}$(?![\s\S])/;
const unavailable=()=>Object.assign(new Error("Session verification unavailable"),{status:503,code:"SESSION_UNAVAILABLE"});

function verifiedClaims(token,userId){
  try{
    const encoded=token.split(".")[1];
    if(encoded.length%4===1)return null;
    const raw=atob(encoded.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(encoded.length/4)*4,"="));
    const claims=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(raw,c=>c.charCodeAt(0))));
    if(!claims||claims.sub!==userId||typeof claims.session_id!=="string"||!UUID.test(claims.session_id)||
      claims.role!=="authenticated"||claims.is_anonymous===true||!Number.isSafeInteger(claims.exp)||
      claims.exp<=Math.floor(Date.now()/1000))return null;
    return claims;
  }catch{return null;}
}

/** This function trusts no identity or session id supplied by a client.
 * The expected user ID comes from the independently authenticated reader.
 * A missing/revoked/expired session returns false; faults throw safely.
 */
async function resolveActiveSession(authorization,config,expectedUserId,fetchImpl){
  const token=parseSupabaseBearer(authorization);
  if(!token)return null;
  const {url,publishableKey}=assertSupabaseAuthConfig(config);
  if(typeof config.secretKey!=="string"||!SECRET.test(config.secretKey))throw unavailable();
  const identity=await verifySupabaseUser(authorization,{url,publishableKey},fetchImpl);
  if(!identity||(expectedUserId!==undefined&&identity.id!==expectedUserId))return null;
  const claims=verifiedClaims(token,identity.id);
  if(!claims)return null;
  try{
    const response=await fetchImpl(url+"/rest/v1/rpc/vdcrafts_active_session",{
      method:"POST",headers:{apikey:config.secretKey,"Content-Type":"application/json",Accept:"application/json"},
      body:JSON.stringify({p_session_id:claims.session_id,p_user_id:identity.id}),
      cache:"no-store",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(8000)
    });
    if(!response.ok)throw unavailable();
    const active=await response.json();
    if(typeof active!=="boolean")throw unavailable();
    return active&&claims.exp>Math.floor(Date.now()/1000)?Object.freeze({id:identity.id,email:identity.email,sessionId:claims.session_id}):null;
  }catch{throw unavailable();}
}


// Server-only context for RPC calls. Never serialize this object to the browser.
export async function verifyActiveSupabaseSession(authorization,config,fetchImpl=globalThis.fetch){
  return resolveActiveSession(authorization,config,undefined,fetchImpl);
}
export async function assertActiveSupabaseSession(authorization,config,expectedUserId,fetchImpl=globalThis.fetch){
  if(typeof expectedUserId!=="string"||!UUID.test(expectedUserId))return false;
  return (await resolveActiveSession(authorization,config,expectedUserId,fetchImpl))!==null;
}

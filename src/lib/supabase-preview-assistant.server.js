// Server-only dry run. No model or Base44 integration is imported.
import {verifyActiveSupabaseSession} from './supabase-active-session.server.js';
const error=(status,code)=>Object.assign(Error(code),{status,code});
const reasons=['ok','duplicate','budget','no_quota','user_quota','rate'];
const plain=x=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype;
const validMessage=m=>plain(m)&&Object.keys(m).length===2&&['user','assistant'].includes(m.role)&&
  typeof m.content==='string'&&m.content.trim().length>0&&m.content.length<=1500;
export async function previewAssistant(auth,config,input,{allowAccount,fetchImpl=globalThis.fetch}={}){
  if(typeof allowAccount!=='function')throw error(503,'AI_UNAVAILABLE');
  if(!plain(input)||Object.keys(input).some(k=>!['messages','lang','assistant','requestId'].includes(k))||
    !Array.isArray(input.messages)||input.messages.length<1||input.messages.length>12||
    !input.messages.every(validMessage)||input.messages.at(-1)?.role!=='user'||
    ![undefined,'fr','en'].includes(input.lang)||![undefined,'vizio','crafta'].includes(input.assistant)||
    typeof input.requestId!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$(?![\s\S])/.test(input.requestId))
    throw error(400,'INVALID_INPUT');
  const requestId=input.requestId,english=input.lang==='en';
  const session=await verifyActiveSupabaseSession(auth,config,fetchImpl);
  if(!session)throw error(401,'UNAUTHORIZED');
  if(await allowAccount(session)!==true)throw error(403,'FORBIDDEN');
  let result;
  try{
    const response=await fetchImpl(config.url+'/rest/v1/rpc/vdcrafts_preview_ai_reserve',{
      method:'POST',headers:{apikey:config.secretKey,'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify({p_user_id:session.id,p_session_id:session.sessionId,p_request_id:requestId}),
      cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(8000)
    });
    if(!response.ok)throw Error();
    result=await response.json();
    if(!plain(result)||!reasons.includes(result.reason)||result.limit!==2||!Number.isInteger(result.remaining)||
      result.remaining<0||result.remaining>2||result.reason==='ok'&&result.remaining>1)throw Error();
  }catch{throw error(503,'AI_UNAVAILABLE');}
  const blocked=result.reason==='ok'?null:result.reason;
  const answer=blocked?(english?'Simulation blocked. No model was contacted.':'Simulation refusée. Aucun modèle contacté.'):
    (english?'Test response. No model was contacted.':'Réponse de test. Aucun modèle contacté.');
  return {answer,blocked,remaining:result.remaining,limit:result.limit,synthetic:true};
}

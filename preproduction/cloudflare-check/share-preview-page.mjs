// Diagnostic UI only. It never keeps auth tokens, passwords or share tokens
// in localStorage, sessionStorage, query strings, cookies or logs.
export const SHARE_PAGE_PATH='/share-preview/';
export const SHARE_SCRIPT_PATH='/share-preview/check.js';
export const SHARE_PAGE=`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>VDCrafts — test de partage</title><style>
:root{color-scheme:light dark;font:16px/1.5 system-ui,sans-serif}body{max-width:680px;margin:6vh auto;padding:24px}form{display:grid;gap:12px;padding:20px;border:1px solid #8886;border-radius:12px}input,button{font:inherit;padding:10px;border-radius:8px;border:1px solid #8888}button{background:#3869e8;color:white;border:0}button:disabled{opacity:.55}pre{white-space:pre-wrap;overflow-wrap:anywhere}
</style></head><body><main><h1>Test de partage privé</h1><p>Préproduction uniquement. Utilise un support appartenant au compte fictif A, nommé « [PRÉPROD] [PARTAGE] … ». Ajoute une image privée dans ce support pour vérifier également son accès. Ne saisis aucune donnée réelle.</p>
<form id="check"><label for="project">Identifiant du support fictif</label><input id="project" required autocomplete="off" placeholder="UUID du support"><label for="a">Mot de passe fictif A</label><input id="a" type="password" required autocomplete="off"><label for="b">Mot de passe fictif B</label><input id="b" type="password" required autocomplete="off"><button id="run">Tester le partage puis le révoquer</button><button id="recover" type="button">Révoquer un partage de test interrompu</button></form>
<pre id="result" aria-live="polite">Aucun test lancé.</pre><p><a href="/editor-preview/">Éditeur fictif</a></p></main><script src="/share-preview/check.js" defer></script></body></html>`;
export const SHARE_SCRIPT=String.raw`
const form=document.getElementById('check'),run=document.getElementById('run'),recover=document.getElementById('recover'),out=document.getElementById('result');
const EXPECTED='https://rxfioomvggnjixyezfrp.supabase.co',A='test-a@example.com',B='test-b@example.com',BID='828b2856-d98a-4ccc-adc3-186fe8d1f1f5';
const safe=(url,options={})=>fetch(url,{...options,cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
const output=lines=>{out.textContent=lines.join('\n')};
const rpc=(path,payload,token)=>safe(path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(payload)});
async function checked(response){if(!response.ok)throw Error('HTTP '+response.status);return response.json();}
async function auth(config,email,password){
 const r=await checked(await safe(config.url+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:config.key,'Content-Type':'application/json'},body:JSON.stringify({email,password})}));
 if(r.user?.email!==email||typeof r.access_token!=='string')throw Error('Identité fictive non vérifiée');
 return r.access_token;
}
async function logout(config,token){if(!token)return true;try{return (await safe(config.url+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:config.key,Authorization:'Bearer '+token}})).ok;}catch{return false;}}
async function execute(recoveryOnly=false){
 if(run.disabled)return;
 const id=document.getElementById('project').value.trim(),aInput=document.getElementById('a'),bInput=document.getElementById('b');
 let pa=aInput.value,pb=bInput.value; aInput.value='';bInput.value='';
 if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)||!pa||(!recoveryOnly&&!pb)){output(['Renseigne le support et les mots de passe fictifs.']);return;}
 run.disabled=recover.disabled=true;
 let config,ta,tb,share=null,attempted=false;const lines=[];
 const add=s=>{lines.push(s);output(lines)};
 const status=()=>rpc('/api/vdcrafts/share-status',{id},ta).then(checked);
 const revoke=state=>rpc('/api/vdcrafts/share-write',{id,revision:state.updated_date,mode:'none',viewers:[],expiresAt:null},ta).then(checked);
 try{
  config=await checked(await safe('/config'));
  if(config.url!==EXPECTED||!/^sb_publishable_[a-zA-Z0-9_-]{16,}$/.test(config.key))throw Error('Configuration refusée');
  ta=await auth(config,A,pa);pa='';
  const initial=await status();add('Propriétaire et support fictif : OK');
  if(recoveryOnly){if(initial.share_mode==='none'){add('Aucun partage actif.');return;}await revoke(initial);add('Révocation : OK');return;}
  if(initial.share_mode!=='none')throw Error('Partage déjà actif : utilise la récupération avant un nouveau test.');
  tb=await auth(config,B,pb);pb='';
  attempted=true;
  share=await rpc('/api/vdcrafts/share-write',{id,revision:initial.updated_date,mode:'view',viewers:[BID],expiresAt:new Date(Date.now()+15*60*1000).toISOString()},ta).then(checked);
  if(typeof share.share_token!=='string')throw Error('Réponse de partage invalide');
  add('Lien restreint créé : OK');
  const token=share.share_token;
  if((await rpc('/api/vdcrafts/shared-project',{token},null)).status!==404)throw Error('Visiteur non refusé');
  add('Visiteur anonyme refusé : OK');
  const data=await rpc('/api/vdcrafts/shared-project',{token},tb).then(checked);
  add('Destinataire B autorisé : OK');
  const refs=[...new Set((data.content?.pages??[]).flatMap(p=>(p.elements??[]).filter(e=>e.type==='image'&&typeof e.fileUri==='string').map(e=>e.fileUri)))];
  if(refs.length){
   const image=await rpc('/api/vdcrafts/shared-file',{token,reference:refs[0]},tb);
   if(!image.ok||!['image/png','image/jpeg','image/webp'].includes(image.headers.get('content-type'))||!image.headers.get('cache-control')?.includes('no-store')||(await image.blob()).size<1)throw Error('Image partagée refusée ou invalide');
   add('Image privée accessible sans cache : OK');
  }else add('Image privée : non testée (aucune image dans le support).');
  await revoke(share);attempted=false;
  if((await rpc('/api/vdcrafts/shared-project',{token},tb)).status!==404)throw Error('Lien non révoqué');
  add('Lien révoqué et ancien accès refusé : OK');
  if(refs.length){if((await rpc('/api/vdcrafts/shared-file',{token,reference:refs[0]},tb)).status!==404)throw Error('Image encore accessible');add('Ancienne image refusée : OK');}
 }catch(e){add('Interrompu : '+(e.message||'erreur'));}
 finally{
  pa=pb='';
  if(attempted&&ta){try{const current=await status();if(current.share_mode!=='none'&&share&&typeof share.share_token==='string'&&current.share_token===share.share_token&&current.updated_date===share.updated_date&&JSON.stringify(current.share_viewers)===JSON.stringify([BID])){await revoke(current);add('Nettoyage : lien révoqué.');}else if(current.share_mode!=='none')add('Nettoyage non confirmé : utilise la récupération.');}catch{add('Nettoyage non confirmé : utilise la récupération.');}}
  const outcomes=await Promise.all([config?logout(config,ta):true,config?logout(config,tb):true]);
  ta=tb=null;share=null;
  add(outcomes.every(Boolean)?'Sessions effacées.':'Sessions effacées localement ; déconnexion serveur non confirmée.');
  run.disabled=recover.disabled=false;
 }
}
form.addEventListener('submit',e=>{e.preventDefault();void execute();});recover.addEventListener('click',()=>void execute(true));
`;

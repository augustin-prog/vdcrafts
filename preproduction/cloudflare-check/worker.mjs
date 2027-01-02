// Isolated smoke-test Worker. Do not mount on vdcrafts.com.
// The test password goes directly from the browser to the configured Supabase project.
import { verifySupabaseUser } from "../../src/lib/supabase-auth.server.js";
import { createSupabaseProjectReader } from "../../src/lib/supabase-project-read.server.js";

import { editorPreview } from "./editor-preview.mjs";
import { sharePreview } from "./share-preview.mjs";
import { storageCheck } from "./storage-check.mjs";
import { projectWriteCheck } from "./project-write-check.mjs";
import { sessionFileCheck } from "./session-file-check.mjs";
import { transactionCheck } from "./transaction-check.mjs";

const FIXTURES = Object.freeze({"test-a@example.com":"vdcrafts-preprod-fixture-a","test-b@example.com":"vdcrafts-preprod-fixture-b"});

// Diagnostic only. No arbitrary project ID, table, SQL, file or data is accepted.
// The project is fixed to the isolated preproduction instance. The caller's
// bearer is verified before any privileged read, and only booleans are returned.
export async function ownerCheck(request, env, fetchImpl = globalThis.fetch) {
  const pub = publicConfig(env);
  const authorization = request.headers.get("Authorization");
  if (!authorization) return {status:401, body:{error:"Authentication required"}};
  if (!pub || pub.url !== "https://rxfioomvggnjixyezfrp.supabase.co") return {status:503, body:{error:"Diagnostic not configured"}};
  const config = {url:pub.url,publishableKey:pub.key,secretKey:env.SUPABASE_SECRET_KEY};
  try {
    const identity = await verifySupabaseUser(authorization, config, fetchImpl);
    if (!identity) return {status:401, body:{error:"Authentication required"}};
    if (!Object.hasOwn(FIXTURES,identity.email)) return {status:403, body:{error:"Access denied"}};
    const own = FIXTURES[identity.email];
    const other = Object.values(FIXTURES).find(id=>id!==own);
    const reader = await createSupabaseProjectReader(authorization,config,fetchImpl);
    if (reader.user.id!==identity.id || reader.user.email!==identity.email || reader.user.role!=="user") return {status:403,body:{error:"Access denied"}};
    const detail = await reader.getOwnedProject(own);
    const list = await reader.listOwnedProjects({limit:10});
    const checks = {ownDetail:detail.id===own && detail.content?.diagnostic==="owner-isolation-v1",
      ownList:list.filter(p=>Object.values(FIXTURES).includes(p.id)).length===1 && list.some(p=>p.id===own) && list.every(p=>!Object.hasOwn(p,"content") && !Object.hasOwn(p,"share_token")),
      foreignDenied:false,missingDenied:false};
    for (const [id,label] of [[other,"foreignDenied"],["vdcrafts-preprod-nonexistent","missingDenied"]]) {
      try { await reader.getOwnedProject(id); }
      catch(err) { if(err?.status!==403 || err?.code!=="FORBIDDEN") throw err; checks[label]=true; }
    }
    const ok=Object.values(checks).every(Boolean);
    return {status:ok?200:409,body:{ok,checks}};
  } catch(err) {
    return {status:err?.status===401?401:err?.status===403?403:503,body:{error:"Diagnostic unavailable"}};
  }
}
export function publicConfig(env = {}) {
  const url = env.SUPABASE_URL;
  const key = env.SUPABASE_PUBLISHABLE_KEY;
  if (typeof url !== "string" || !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) ||
      typeof key !== "string" || !/^sb_publishable_[a-zA-Z0-9_-]{16,}$/.test(key)) return null;
  return { url, key };
}

const PAGE = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>VDCrafts — Préproduction</title>
<style>
:root{color-scheme:light dark;font:16px/1.5 system-ui,sans-serif}
body{max-width:640px;margin:6vh auto;padding:24px}
h1{font-size:26px;margin:0 0 16px}
form{display:grid;gap:12px;border:1px solid #8886;border-radius:12px;padding:20px}
input,select,button{font:inherit;padding:10px;border-radius:8px;border:1px solid #8888}
button{background:#3869e8;color:white;border:0;cursor:pointer}
button:disabled{opacity:.55;cursor:default}
pre{white-space:pre-wrap;overflow-wrap:anywhere;padding:16px;border:1px solid #8886;border-radius:8px}
small{display:block;color:inherit;opacity:.8}
</style></head>
<body><main><h1>VDCrafts — test de préproduction</h1>
<p>Deux comptes fictifs uniquement. N’utilise aucun mot de passe réel. Ce test n’enregistre aucune session et ne modifie aucun projet réel. Il vérifie la lecture des supports et le stockage privé et les modifications de projets fictifs temporaires.</p>
<form id="check">
<label for="account">Compte de test</label>
<select id="account"><option value="test-a@example.com">test-a@example.com</option><option value="test-b@example.com">test-b@example.com</option></select>
<label for="password">Mot de passe fictif</label>
<input id="password" type="password" required autocomplete="off">
<label for="suite">Vérification</label>
<select id="suite"><option value="transaction">Écritures et quotas (nouveau)</option><option value="session">Session et lecture privée</option><option value="full">Tests précédents</option></select>
<button id="run" type="submit" disabled>Lancer le test</button>
<small>Le mot de passe est transmis directement à Supabase, jamais au Worker.</small>
</form>
<pre id="result" aria-live="polite">Vérification de la configuration…</pre>
<small>Aucun résultat n’est envoyé automatiquement. Une capture du statut suffit.</small>
</main><script src="/check.js" defer></script></body></html>`;

const CLIENT = String.raw`
const form=document.getElementById("check");
const run=document.getElementById("run");
const result=document.getElementById("result");
const passwordInput=document.getElementById("password");
let config=null;
const show=(lines)=>{result.textContent=lines.join("\n")};
const safeFetch=(url,options={})=>fetch(url,{...options,cache:"no-store",credentials:"omit",redirect:"error"});
async function init(){
  try{
    const response=await safeFetch("/config");
    if(!response.ok) throw new Error();
    config=await response.json();
    run.disabled=false;
    show(["Configuration chargée. Sélectionne un compte fictif."]);
  }catch{show(["Configuration manquante ou invalide. Vérifie les variables du Worker."])}
}
async function request(path,token,options={}){
  const headers={apikey:config.key,...options.headers};
  if(token) headers.Authorization="Bearer "+token;
  return safeFetch(config.url+path,{...options,headers});
}
function denial(response){
  return response.status===401 || response.status===403 ? "OK — accès refusé"
    : response.ok ? "ÉCHEC — accès direct ouvert"
    : "À vérifier — HTTP "+response.status;
}
form.addEventListener("submit",async event=>{
  event.preventDefault();
  if(!config || run.disabled) return;
  const email=document.getElementById("account").value;
  if(!["test-a@example.com","test-b@example.com"].includes(email)) return;
  let password=passwordInput.value;
  passwordInput.value="";
  run.disabled=true;
  const lines=["Compte : "+email];
  show([...lines,"Vérification en cours…"]);
  let accessToken=null;
  try{
    const signedIn=await request("/auth/v1/token?grant_type=password",null,{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({email,password})
    });
    password="";
    if(!signedIn.ok){lines.push("Connexion : échec (HTTP "+signedIn.status+")");return;}
    const session=await signedIn.json();
    if(typeof session.access_token!=="string" || !session.access_token){
      lines.push("Connexion : réponse invalide");return;
    }
    accessToken=session.access_token;
    lines.push("Connexion : OK");
    const me=await request("/auth/v1/user",accessToken);
    if(!me.ok){lines.push("Identité : échec (HTTP "+me.status+")");return;}
    const identity=await me.json();
    const verified=identity.email===email && !!identity.email_confirmed_at &&
      identity.is_anonymous!==true && typeof identity.id==="string";
    lines.push("Identité confirmée : "+(verified?"OK":"ÉCHEC"));
    if(!verified) return;
    if(document.getElementById("suite")?.value==="transaction"){
      const guest=await safeFetch("/transaction-check",{method:"POST"});
      lines.push("Diagnostic / visiteur : "+denial(guest));
      const response=await safeFetch("/transaction-check",{method:"POST",headers:{Authorization:"Bearer "+accessToken}});
      const outcome=await response.json();
      if(outcome.checks){
        for(const [key,label] of [["created","Projet créé par transaction"],["measured","Pages et octets recalculés"],["contentQuotaDenied","Dépassement du quota refusé"],["saved","Sauvegarde enregistrée"],["staleDenied","Ancienne version refusée"],["foreignDenied","Écriture étrangère refusée"],["foreignIntact","Projet étranger intact"],["metadataSaved","Métadonnées enregistrées"],["trashed","Corbeille"],["trashDenied","Écriture en corbeille refusée"],["restored","Restauration intacte"],["visitorRpcDenied","RPC direct visiteur refusé"],["userRpcDenied","RPC direct connecté refusé"],["cleaned","Projets temporaires supprimés"]]){
          lines.push(label+" : "+(outcome.checks[key]===true?"OK":"ÉCHEC / non vérifié"));
        }
        lines.push("Bilan : "+(response.ok&&outcome.ok===true?"OK":"À vérifier (HTTP "+response.status+")"));
      }else{lines.push("Diagnostic : À vérifier (HTTP "+response.status+")");}
      return;
    }
    if(document.getElementById("suite")?.value==="session"){
      const guest=await safeFetch("/session-file-check",{method:"POST"});
      lines.push("Diagnostic / visiteur : "+denial(guest));
      const response=await safeFetch("/session-file-check",{method:"POST",headers:{Authorization:"Bearer "+accessToken}});
      const outcome=await response.json();
      if(outcome.checks){
        for(const [key,label] of [["sessionActive","Session active"],["uploaded","Images fictives déposées"],["ownBytes","Son image intacte"],["privateResponse","Réponse privée sans cache"],["foreignExists","Autre image présente"],["foreignDenied","Image étrangère refusée"],["mismatchDenied","Référence croisée refusée"],["logout","Déconnexion"],["revokedSessionDenied","Ancienne session refusée"],["revokedFileDenied","Image refusée après déconnexion"],["fileStillPresent","Image toujours présente côté serveur"],["cleaned","Images temporaires supprimées"]]){
          lines.push(label+" : "+(outcome.checks[key]===true?"OK":"ÉCHEC / non vérifié"));
        }
        if(outcome.checks.logout===true)accessToken=null;
        lines.push("Bilan : "+(response.ok&&outcome.ok===true?"OK":"À vérifier (HTTP "+response.status+")"));
      }else{lines.push("Diagnostic : À vérifier (HTTP "+response.status+")");}
      return;
    }
    const tables=["profiles","projects","subscriptions"];
    for(const table of tables){
      const guest=await request("/rest/v1/"+table+"?select=id&limit=1",null);
      lines.push(table+" / visiteur : "+denial(guest));
      const auth=await request("/rest/v1/"+table+"?select=id&limit=1",accessToken);
      lines.push(table+" / connecté : "+denial(auth));
    }
    const guestOwner=await safeFetch("/owner-check");
    lines.push("Backend / visiteur : "+denial(guestOwner));
    const owner=await safeFetch("/owner-check",{headers:{Authorization:"Bearer "+accessToken}});
    const outcome=await owner.json();
    if(owner.ok && outcome.ok===true){
      for(const [key,label] of [["ownDetail","Son projet"],["ownList","Sa liste"],["foreignDenied","Projet de l’autre compte refusé"],["missingDenied","Projet inexistant refusé"]]){
        lines.push(label+" : "+(outcome.checks?.[key]===true?"OK":"ÉCHEC"));
      }
    }else{lines.push("Backend / connecté : "+(owner.status===503?"À configurer ou à vérifier":"ÉCHEC (HTTP "+owner.status+")"));}
    if(owner.ok && outcome.ok===true){
      const guestStorage=await safeFetch("/storage-check",{method:"POST"});
      lines.push("Stockage / visiteur backend : "+denial(guestStorage));
      const storage=await safeFetch("/storage-check",{method:"POST",headers:{Authorization:"Bearer "+accessToken}});
      const stored=await storage.json();
      if(stored.checks){
        for(const [key,label] of [["uploaded","Images fictives déposées"],["ownBytes","Son image intacte"],["foreignExists","Autre image présente"],["publicDenied","Lien public refusé"],["visitorDenied","Stockage direct visiteur refusé"],["directUserDenied","Stockage direct connecté refusé"],["foreignDirectDenied","Image étrangère directe refusée"],["signedRead","Lecture avec lien signé"],["foreignSignDenied","Signature étrangère refusée"],["expiredDenied","Lien expiré refusé (hors cache)"],["cleaned","Images temporaires supprimées"]]){
          lines.push(label+" : "+(stored.checks[key]===true?"OK":"ÉCHEC / non vérifié"));
        }
      }else{lines.push("Stockage : À vérifier (HTTP "+storage.status+")");}
      const guestWrite=await safeFetch("/project-write-check",{method:"POST"});
      lines.push("Modifications / visiteur backend : "+denial(guestWrite));
      const writes=await safeFetch("/project-write-check",{method:"POST",headers:{Authorization:"Bearer "+accessToken}});
      const written=await writes.json();
      if(written.checks){
        for(const [key,label] of [["created","Projets temporaires créés"],["saved","Modification enregistrée"],["visitorWriteDenied","Modification directe visiteur refusée"],["userWriteDenied","Modification directe connecté refusée"],["foreignWriteDenied","Modification du projet d’autrui refusée"],["foreignIntact","Projet d’autrui intact"],["staleWriteDenied","Ancienne version refusée"],["trashed","Mise en corbeille"],["restored","Restauration intacte"],["cleaned","Projets temporaires supprimés"]]){
          lines.push(label+" : "+(written.checks[key]===true?"OK":"ÉCHEC / non vérifié"));
        }
      }else{lines.push("Modifications : À vérifier (HTTP "+writes.status+")");}
    }else{lines.push("Stockage : non testé (backend non validé)");}

  }catch{lines.push("Test interrompu : erreur réseau ou réponse invalide.")}
  finally{
    password="";
    if(accessToken){
      try{
        const out=await request("/auth/v1/logout?scope=local",accessToken,{method:"POST"});
        lines.push("Fin de session : "+(out.ok?"OK":"À vérifier"));
      }catch{lines.push("Fin de session : à vérifier")}
      accessToken=null;
    }
    run.disabled=false;
    show(lines);
  }
});
init();
`;

function headers(config, type) {
  return {
    "Content-Type": type,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'" +
      (config ? " "+config.url : "")+"; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  };
}

export default {
  async fetch(request, env) {
    const config = publicConfig(env);
    const path = new URL(request.url).pathname;
    const share=await sharePreview(request,env,config);
    if(share)return share;
    const preview=await editorPreview(request,env,config);
    if(preview)return preview;
    const reply = (body, type, status = 200) =>
      new Response(body,{status,headers:headers(config,type)});
    if (path === "/transaction-check") {
      if(request.method!=="POST") return reply("Method Not Allowed","text/plain",405);
      const {status,body}=await transactionCheck(request,env);
      return reply(JSON.stringify(body),"application/json",status);
    }
    if (path === "/session-file-check") {
      if(request.method!=="POST") return reply("Method Not Allowed","text/plain",405);
      const {status,body}=await sessionFileCheck(request,env);
      return reply(JSON.stringify(body),"application/json",status);
    }
    if (path === "/project-write-check") {
      if(request.method!=="POST") return reply("Method Not Allowed","text/plain",405);
      const {status,body}=await projectWriteCheck(request,env);
      return reply(JSON.stringify(body),"application/json",status);
    }
    if (path === "/storage-check") {
      if(request.method!=="POST") return reply("Method Not Allowed","text/plain",405);
      const {status,body}=await storageCheck(request,env);
      return reply(JSON.stringify(body),"application/json",status);
    }
    if (request.method !== "GET") return reply("Method Not Allowed","text/plain",405);
    if (path === "/health") return reply(JSON.stringify({ok:true,supabaseConfigured:!!config}),"application/json");
    if (path === "/config") return reply(JSON.stringify(config ?? {error:"Not configured"}),"application/json",config ? 200 : 503);
    if (path === "/owner-check") {
      if(new URL(request.url).search) return reply(JSON.stringify({error:"Invalid input"}),"application/json",400);
      const {status,body}=await ownerCheck(request,env);
      return reply(JSON.stringify(body),"application/json",status);
    }
    if (path === "/check.js") return reply(CLIENT,"text/javascript; charset=utf-8");
    if (path === "/") return reply(PAGE,"text/html; charset=utf-8");
    return reply("Not Found","text/plain",404);
  },
};

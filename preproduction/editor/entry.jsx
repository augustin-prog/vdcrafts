import React,{useEffect,useMemo,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {Toaster} from "sonner";
import EditorApp from "@/components/editor/EditorApp";
import {createDoc} from "@/lib/editor/model";
import {createSupabaseProjectClient,createSupabaseEditorSaveSession} from "@/lib/supabase-project-client";
import {LanguageProvider} from "@/lib/i18n/LanguageContext";
import {FileContext} from "./private-image";
import "@/index.css";
import "./preview.css";

const PREFIX="[PRÉPROD] ";
const EXPECTED="https://rxfioomvggnjixyezfrp.supabase.co";
const ACCOUNTS=["test-a@example.com","test-b@example.com"];
const safe=(url,options={})=>fetch(url,{...options,credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer"});
const prefixed=title=>PREFIX+(String(title||"").replace(/^\[PRÉPROD\]\s*/,"").trim().slice(0,200-PREFIX.length)||"Sans titre");
const auth= (config,path,options={},token=null)=>safe(config.url+path,{...options,headers:{apikey:config.key,...options.headers,...(token?{Authorization:"Bearer "+token}:{})}});

function ActualEditor({project,api,onBack}){
  const save=useMemo(()=>createSupabaseEditorSaveSession(api,project),[api,project]);
  const scope=useMemo(()=>({id:project.id,api}),[project.id,api]);
  return <FileContext.Provider value={scope}>
    <EditorApp project={project} previewMode onBack={onBack} onSave={patch=>save.save({...patch,title:prefixed(patch.title)})}/>
  </FileContext.Provider>;
}
function App(){
  const [config,setConfig]=useState(null),[account,setAccount]=useState(ACCOUNTS[0]),[session,setSession]=useState(null),[projects,setProjects]=useState([]),[project,setProject]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  const token=useRef(null),password=useRef(null),lock=useRef(false);
  const api=useMemo(()=>createSupabaseProjectClient({getAccessToken:()=>token.current}),[]);
  useEffect(()=>{
    let alive=true;
    safe("/config").then(async r=>{if(!r.ok)throw Error();const c=await r.json();if(c.url!==EXPECTED||!/^sb_publishable_[a-zA-Z0-9_-]{16,}$/.test(c.key))throw Error();if(alive)setConfig(c);}).catch(()=>{if(alive)setMessage("Configuration de préproduction indisponible.");});
    return()=>{alive=false;};
  },[]);
  const refresh=async()=>setProjects((await api.list()).filter(p=>!p.deleted_at));
  const perform=async fn=>{if(lock.current)return;lock.current=true;setBusy(true);setMessage("");try{await fn();}catch(e){setMessage(e?.status?e.message:"Opération impossible. Réessaie sans quitter l’éditeur.");}finally{setBusy(false);lock.current=false;}};
  async function login(e){
    e.preventDefault();
    let pass=password.current.value;password.current.value="";
    await perform(async()=>{
      if(!config||!ACCOUNTS.includes(account)||!pass)throw Error();
      try{
        const r=await auth(config,"/auth/v1/token?grant_type=password",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:account,password:pass})});
        pass="";
        if(!r.ok)throw Error();
        const result=await r.json();
        if(result.user?.email!==account||typeof result.access_token!=="string")throw Error();
        token.current=result.access_token;
        await refresh();setSession(account);
      }catch{
        const t=token.current;token.current=null;
        if(t)await auth(config,"/auth/v1/logout?scope=local",{method:"POST"},t).catch(()=>{});
        setMessage("Connexion ou accès refusé. Vérifie le compte fictif et son mot de passe.");
      }
    });
    pass="";
  }
  async function logout(){
    await perform(async()=>{
      const t=token.current;
      try{
        const r=await auth(config,"/auth/v1/logout?scope=local",{method:"POST"},t);
        if(!r.ok)throw Error();
      }catch{setMessage("Session effacée localement ; révocation serveur non confirmée.");}
      finally{token.current=null;setProject(null);setProjects([]);setSession(null);}
    });
  }
  if(project)return <ActualEditor project={project} api={api} onBack={()=>{setProject(null);void perform(refresh);}}/>;
  return <main className="preview-shell">
    <h1>VDCrafts — éditeur de préproduction</h1>
    <p>Environnement isolé. Utilise uniquement des comptes et des supports fictifs. Les images de test sont importées dans un stockage privé (PNG, JPEG, WebP). La bibliothèque personnelle de test est disponible. L’IA, le partage et les anciens fichiers Base44 ne sont pas raccordés.</p>
    {!session?<form onSubmit={login}>
      <label>Compte fictif<select value={account} onChange={e=>setAccount(e.target.value)}>{ACCOUNTS.map(a=><option key={a}>{a}</option>)}</select></label>
      <label>Mot de passe fictif<input ref={password} type="password" autoComplete="off" required/></label>
      <button disabled={!config||busy}>{busy?"Connexion…":"Ouvrir mes supports"}</button>
      <small>Le mot de passe est transmis directement à Supabase. Aucun jeton n’est enregistré dans le navigateur.</small>
    </form>:<section>
      <div className="preview-row"><b>{session}</b><button disabled={busy} onClick={logout}>Déconnexion</button></div>
      <button disabled={busy} onClick={()=>perform(async()=>{const result=await api.write({action:"create",metadata:{title:PREFIX+"Page blanche"},content:createDoc()});setProject(await api.get(result.id));})}>Créer une page blanche</button>
      <h2>Mes supports de test</h2>
      {!projects.length&&<p>Aucun support de préproduction.</p>}
      {projects.map(p=><div key={p.id} className="preview-row"><span>{p.title}{p.title?.startsWith(PREFIX+"[PARTAGE] ") && <small style={{display:"block",overflowWrap:"anywhere"}}>Identifiant de test <code>{p.id}</code></small>}</span><button disabled={busy} onClick={()=>perform(async()=>setProject(await api.get(p.id)))}>Ouvrir</button><button disabled={busy} onClick={()=>perform(async()=>{await api.write({action:"trash",id:p.id,revision:p.updated_date});await refresh();})}>Corbeille</button></div>)}
      <small>Les supports fictifs mis en corbeille restent dans la base jusqu’au nettoyage. La sauvegarde automatique utilise la base de préproduction.</small>
    </section>}
    {message&&<p role="alert">{message}</p>}
  </main>;
}
class Boundary extends React.Component{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?<main className="preview-shell"><h1>Erreur de l’éditeur</h1><p>Recharge la page. Les dernières modifications non sauvegardées peuvent avoir été perdues.</p></main>:this.props.children;}
}
createRoot(document.getElementById("root")).render(<Boundary><LanguageProvider><App/><Toaster position="bottom-right"/></LanguageProvider></Boundary>);

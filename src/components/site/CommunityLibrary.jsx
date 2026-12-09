import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Heart, Copy, Globe, Lock } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/AuthContext";
import { useLang } from "@/lib/i18n/LanguageContext";
import { listCommunityTemplates, getMyCommunity, setCommunityProfile, publishCommunityTemplate, unpublishCommunityTemplate, likeCommunityTemplate, useCommunityTemplate } from "@/lib/community-fns";

const CATEGORIES = [
  ["maps","Cartes et croquis","Maps and sketches"],["charts","Graphiques et tableaux","Charts and tables"],["science","Sciences","Science"],["geometry","Mathématiques et géométrie","Math and geometry"],["organisation","Organisation et frises","Organisation and timelines"],["presentation","Présentations","Presentations"],["other","Autres créations","Other creations"],
];
const input = "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm";
const primary = "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50";
const secondary = "inline-flex items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50";

export default function CommunityLibrary({ compact=false }) {
  const {lang}=useLang(),en=lang==="en",L=(fr,english)=>en?english:fr;
  const {isAuthenticated,user,navigateToLogin}=useAuth();
  const navigate=useNavigate();
  const list=useServerFn(listCommunityTemplates),getMine=useServerFn(getMyCommunity);
  const setProfile=useServerFn(setCommunityProfile),publish=useServerFn(publishCommunityTemplate),unpublish=useServerFn(unpublishCommunityTemplate);
  const like=useServerFn(likeCommunityTemplate),copyTemplate=useServerFn(useCommunityTemplate);
  const [items,setItems]=useState([]),[mine,setMine]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState(false),[busy,setBusy]=useState("");
  const [category,setCategory]=useState("all"),[sort,setSort]=useState("popular"),[alias,setAlias]=useState("");
  const [projectId,setProjectId]=useState(""),[title,setTitle]=useState(""),[description,setDescription]=useState(""),[publishCategory,setPublishCategory]=useState("other"),[confirmed,setConfirmed]=useState(false);
  const refresh=useCallback(async()=>{
    setLoading(true);setError(false);
    try {
      const result=await list();
      setItems(Array.isArray(result)?result:[]);
    } catch {setError(true);}
    if(isAuthenticated&&!compact){
      try{const data=await getMine();setMine(data);setAlias(data.profile?.alias||"");}catch{setMine(null);}
    } else setMine(null);
    setLoading(false);
  },[list,getMine,isAuthenticated,compact,user?.id]);
  useEffect(()=>{refresh();},[refresh]);
  const act=async(key,fn)=>{
    setBusy(key);
    try{await fn();await refresh();}
    catch(e){toast.error(e?.message||L("Action impossible","Action failed"));}
    finally{setBusy("");}
  };
  const visible=items.filter(t=>category==="all"||t.category===category).sort((a,b)=>sort==="likes"?b.likes-a.likes||b.uses-a.uses:sort==="uses"?b.uses-a.uses||b.likes-a.likes:b.likes+b.uses-a.likes-a.uses||b.uses-a.uses);
  const catLabel=key=>{const c=CATEGORIES.find(x=>x[0]===key);return c?c[en?2:1]:key;};
  // L'accueil ne montre que les modèles réellement publiés. Aucun
  // emplacement vide, message d'erreur, formulaire ou texte promotionnel.
  if (compact) {
    if (loading || error || !visible.length) return null;
    return (
      <section id="communaute" className="scroll-mt-24 border-t border-border py-8 sm:py-10">
        <div className="mx-auto w-full max-w-[1160px] px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{L("Modèles populaires", "Popular templates")}</h2>
            <Link to="/modeles" hash="communaute" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">{L("Voir tous les modèles", "See all templates")}<ArrowRight className="h-4 w-4"/></Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {visible.slice(0,6).map(t=>(
              <Link key={t.id} to="/modeles" hash="communaute" className="min-w-0 rounded-xl border border-border bg-card p-3 hover:border-primary/50">
                <p className="text-xs text-muted-foreground">{catLabel(t.category)}</p>
                <h3 className="mt-1 break-words text-sm font-bold">{t.title}</h3>
                <p className="mt-1 truncate text-xs text-muted-foreground">{L("Par","By")} {t.author}</p>
                <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1" title={L("J’aime","Likes")}><Heart className="h-3.5 w-3.5"/>{t.likes}</span>
                  <span className="inline-flex items-center gap-1" title={L("Utilisateurs","Users")}><Copy className="h-3.5 w-3.5"/>{t.uses}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    );
  }
  return <div className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h2 className="text-2xl font-extrabold tracking-tight">{L("Modèles de la communauté","Community templates")}</h2><p className="mt-2 text-sm text-muted-foreground">{L("Des créations partagées volontairement, à réutiliser dans votre propre espace.","Creations shared voluntarily, ready to reuse in your own workspace.")}</p></div>
      {compact?<Link to="/modeles" hash="communaute" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">{L("Voir la communauté","Explore the community")}<ArrowRight className="h-4 w-4"/></Link>:<div className="flex flex-wrap gap-2">
        <select aria-label={L("Catégorie","Category")} className={input+" w-auto"} value={category} onChange={e=>setCategory(e.target.value)}><option value="all">{L("Toutes les catégories","All categories")}</option>{CATEGORIES.map(c=><option key={c[0]} value={c[0]}>{c[en?2:1]}</option>)}</select>
        <select aria-label={L("Tri","Sort")} className={input+" w-auto"} value={sort} onChange={e=>setSort(e.target.value)}><option value="popular">{L("Popularité","Popularity")}</option><option value="likes">{L("Les plus aimés","Most liked")}</option><option value="uses">{L("Les plus utilisés","Most used")}</option></select>
      </div>}
    </div>
    {!compact&&isAuthenticated&&mine&&<details className="rounded-2xl border border-border bg-card p-4">
      <summary className="cursor-pointer font-semibold">{L("Publier et gérer mes modèles","Publish and manage my templates")}</summary>
      <div className="mt-4 space-y-4">
        <div className="rounded-xl border border-border p-3">
          <h3 className="flex items-center gap-2 text-sm font-bold">{mine.profile.enabled?<Globe className="h-4 w-4"/>:<Lock className="h-4 w-4"/>}{mine.profile.enabled?L("Profil public actif","Public profile enabled"):L("Profil privé","Private profile")}</h3>
          <p className="mt-2 text-xs text-muted-foreground">{L("Seuls votre pseudonyme et les copies que vous choisissez de publier seront visibles. Vos projets originaux restent privés.","Only your alias and copies you choose to publish are visible. Original projects stay private.")}</p>
          <label className="mt-3 block text-sm">{L("Pseudonyme public","Public alias")}<input className={input+" mt-1"} maxLength={40} value={alias} onChange={e=>setAlias(e.target.value)} placeholder={L("Choisissez un pseudonyme","Choose an alias")}/></label>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={primary} disabled={!!busy||alias.trim().length<2} onClick={()=>act("profile",()=>setProfile({data:{enabled:true,alias:alias.trim()}}))}>{mine.profile.enabled?L("Enregistrer le pseudonyme","Save alias"):L("Activer mon profil public","Enable public profile")}</button>
            {mine.profile.enabled&&<button type="button" className={secondary} disabled={!!busy} onClick={()=>{if(window.confirm(L("Rendre le profil privé et retirer tous les modèles publics ?","Make profile private and withdraw all public templates?")))act("profile",()=>setProfile({data:{enabled:false,alias:""}}));}}>{L("Revenir en privé","Make private")}</button>}
          </div>
        </div>
        {mine.profile.enabled&&<div className="space-y-3 rounded-xl border border-border p-3">
          <h3 className="font-bold text-sm">{L("Publier une copie d’un support","Publish a copy of a project")}</h3>
          <label className="block text-sm">{L("Support enregistré","Saved project")}<select className={input+" mt-1"} value={projectId} onChange={e=>{setProjectId(e.target.value);setTitle(mine.projects.find(p=>p.id===e.target.value)?.title||"");setConfirmed(false);}}><option value="">{L("Sélectionner un support","Select a project")}</option>{mine.projects.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
          <label className="block text-sm">{L("Titre public","Public title")}<input className={input+" mt-1"} maxLength={120} value={title} onChange={e=>setTitle(e.target.value)}/></label>
          <label className="block text-sm">{L("Description","Description")}<textarea className={input+" mt-1"} rows={2} maxLength={500} value={description} onChange={e=>setDescription(e.target.value)}/></label>
          <label className="block text-sm">{L("Catégorie","Category")}<select className={input+" mt-1"} value={publishCategory} onChange={e=>setPublishCategory(e.target.value)}>{CATEGORIES.map(c=><option key={c[0]} value={c[0]}>{c[en?2:1]}</option>)}</select></label>
          <p className="text-xs text-muted-foreground">{L("Vérifiez toutes les pages et les calques, même masqués. Les fichiers importés et liens externes ne sont pas acceptés pour le moment. Une copie déjà créée par un autre utilisateur restera indépendante.","Check all pages and layers, even hidden ones. Imported files and external links are not supported yet. Copies already created by another user remain independent.")}</p>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} className="mt-1"/>{L("Je confirme avoir les droits nécessaires et souhaite rendre ce contenu public et réutilisable.","I confirm I have the necessary rights and want this content to be public and reusable.")}</label>
          <button type="button" className={primary} disabled={!!busy||!projectId||!title.trim()||!confirmed} onClick={()=>act("publish",async()=>{await publish({data:{projectId,title:title.trim(),description:description.trim(),category:publishCategory,confirmed:true}});setConfirmed(false);toast.success(L("Modèle publié","Template published"));})}>{L("Publier le modèle","Publish template")}</button>
        </div>}
        {mine.templates.length>0&&<div className="space-y-2"><h3 className="text-sm font-bold">{L("Mes publications","My publications")}</h3>{mine.templates.map(t=><div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3"><span className="text-sm">{t.title} · {t.published&&mine.profile.enabled?L("Public","Public"):L("Retiré","Withdrawn")}</span>{t.published&&<button type="button" disabled={!!busy} className={secondary} onClick={()=>act(t.id,()=>unpublish({data:{templateId:t.id}}))}>{L("Retirer","Withdraw")}</button>}</div>)}</div>}
      </div>
    </details>}
    {!compact&&!isAuthenticated&&<button type="button" onClick={()=>navigateToLogin()} className={secondary}>{L("Se connecter pour publier ou utiliser un modèle","Sign in to publish or use a template")}</button>}
    {loading?<p className="text-sm text-muted-foreground">{L("Chargement…","Loading…")}</p>:error?<div className="rounded-xl border border-border p-4 text-sm text-muted-foreground">{L("La bibliothèque communautaire est momentanément indisponible.","The community library is temporarily unavailable.")} <button type="button" onClick={refresh} className="font-semibold text-primary">{L("Réessayer","Retry")}</button></div>:visible.length===0?<div className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">{L("Aucun modèle communautaire publié pour le moment.","No community templates published yet.")}</div>:<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {visible.slice(0,compact?6:visible.length).map(t=>{
        const liked=mine?.liked?.includes(t.id);
        return <article key={t.id} className="flex min-w-0 flex-col rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-semibold text-brand-cyan-ink">{catLabel(t.category)}</p><h3 className="mt-2 break-words font-bold">{t.title}</h3><p className="mt-1 text-xs text-muted-foreground">{L("Par","By")} {t.author}</p><p className="mt-2 flex-1 break-words text-sm text-muted-foreground">{t.description}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1"><Heart className="h-4 w-4"/>{t.likes} {L("J’aime","likes")}</span><span className="inline-flex items-center gap-1"><Copy className="h-4 w-4"/>{t.uses} {L("utilisateurs","users")}</span></div>
          {compact?<Link to="/modeles" hash="communaute" className={secondary+" mt-3"}>{L("Voir les modèles","View templates")}</Link>:<div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={secondary} disabled={!!busy||isAuthenticated&&!mine} aria-pressed={!!liked} onClick={()=>isAuthenticated?act("like-"+t.id,()=>like({data:{templateId:t.id,liked:!liked}})):navigateToLogin()}><Heart className={"h-4 w-4 "+(liked?"fill-current text-red-500":"")}/>{liked?L("Aimé","Liked"):L("J’aime","Like")}</button>
            <button type="button" className={primary} disabled={!!busy} onClick={()=>{if(!isAuthenticated){navigateToLogin();return;}act("use-"+t.id,async()=>{const p=await copyTemplate({data:{templateId:t.id}});navigate({to:"/editor/$projectId",params:{projectId:p.id}});});}}>{L("Utiliser","Use")}<ArrowRight className="h-4 w-4"/></button>
          </div>}
        </article>;
      })}
    </div>}
    <p className="text-xs text-muted-foreground">{L("Les utilisations correspondent aux comptes ayant créé une copie. Les modèles publics n’affectent jamais vos projets privés.","Uses count accounts that created a copy. Public templates never affect your private projects.")}</p>
  </div>;
}
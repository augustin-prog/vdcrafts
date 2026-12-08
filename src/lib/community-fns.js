import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { buildEntitlements } from "@/lib/billing/entitlements.server";
import { isTrashed } from "@/lib/trash";

export const COMMUNITY_CATEGORIES = ["maps","charts","science","geometry","organisation","presentation","other"];
const id = z.string().min(1).max(100);
const category = z.enum(["maps","charts","science","geometry","organisation","presentation","other"]);
const rows = p => Array.isArray(p) ? p : p?.items || [];
const denied = message => Object.assign(new Error(message), { status: 403 });
const find = async (entity, query) => rows(await entity.filter(query, {limit:1}))[0] || null;

// Tous les accès publics passent par ces fonctions. Les entités restent
// privées (règles administrateur) et les identifiants de comptes ne sont jamais renvoyés au public.
async function all(entity, query, max = 5000) {
  const result = [];
  const seen = new Set();
  for(let skip=0; skip<max; skip+=100) {
    const page=rows(await entity.filter(query,{sort:"-created_date",limit:100,skip}));
    if (!page.length) return result;
    for(const item of page) {
      if(seen.has(item.id)) throw new Error("Pagination indisponible");
      seen.add(item.id); result.push(item);
    }
    if(page.length<100) return result;
  }
  throw new Error("Limite temporaire de la bibliothèque atteinte");
}
const entities = context => context.getBase44().asServiceRole.entities;
const profiles = async e => new Map((await all(e.CommunityProfile,{enabled:true})).map(p=>[p.user_id,p]));
const profileFor = (e,userId) => find(e.CommunityProfile,{user_id:userId});
async function publishedTemplate(e, templateId) {
  const t=await find(e.CommunityTemplate,{id:templateId,published:true});
  if(!t) throw denied("Ce modèle n’est plus disponible.");
  const p=await profileFor(e,t.author_id);
  if(!p?.enabled) throw denied("Ce modèle n’est plus disponible.");
  return t;
}

// Première version : pas de fichiers importés, liens externes ni identifiants
// d'accès aux ressources privées. Le contenu est une copie indépendante.
// Les textes et les pages du support sont publiés volontairement par son auteur.
function safeSnapshot(doc) {
  if(!doc || !Array.isArray(doc.pages) || !doc.pages.length) throw denied("Le support est vide ou invalide.");
  const json=JSON.stringify(doc);
  if(new TextEncoder().encode(json).length>1000000) throw denied("Ce modèle est trop volumineux pour la bibliothèque.");
  const copy=JSON.parse(json);
  const stack=[copy];
  while(stack.length) {
    const value=stack.pop();
    if(!value || typeof value!=="object") continue;
    if(["image","video","audio","embed","file"].includes(value.type)) throw denied("Les médias importés ne sont pas encore pris en charge dans les modèles publics.");
    for(const [key,item] of Object.entries(value)) {
      if(["__proto__","constructor","prototype"].includes(key)) throw denied("Contenu non pris en charge.");
      if(typeof item==="string" && (/^(https?:|data:|blob:|file:|javascript:|\/\/)/i.test(item.trim()) || /^(file_?id|file_?url|file_?uri|signed_?url|src|href|url)$/i.test(key) && item.trim())) throw denied("Retirez les liens et fichiers importés avant de publier ce modèle.");
      if(item && typeof item==="object") stack.push(item);
    }
  }
  return copy;
}

export const listCommunityTemplates = createServerFn({method:"GET"})
  .handler(async ({context})=>{
    const e=entities(context);
    const [active,templates,reactions]=await Promise.all([profiles(e),all(e.CommunityTemplate,{published:true}),all(e.CommunityReaction,{})]);
    const stats=new Map();
    for(const r of reactions){
      if(!stats.has(r.template_id)) stats.set(r.template_id,{like:new Set(),use:new Set()});
      if(r.kind==="like"||r.kind==="use") stats.get(r.template_id)[r.kind].add(r.user_id);
    }
    return templates.filter(t=>active.has(t.author_id)).map(t=>({
      id:t.id,title:t.title,description:t.description||"",category:t.category,
      author:active.get(t.author_id).alias,
      likes:stats.get(t.id)?.like.size||0,uses:stats.get(t.id)?.use.size||0,
    })).sort((a,b)=>(b.likes+b.uses)-(a.likes+a.uses)||b.uses-a.uses||a.id.localeCompare(b.id));
  });

export const getMyCommunity = createServerFn({method:"GET"}).middleware([requireUser])
  .handler(async ({context})=>{
    const e=entities(context),userId=context.user.id;
    const [profile,templates,projects,reactions]=await Promise.all([
      profileFor(e,userId),all(e.CommunityTemplate,{author_id:userId}),
      all(context.getBase44().entities.Project,{created_by_id:userId}),all(e.CommunityReaction,{user_id:userId,kind:"like"})
    ]);
    return {
      profile:{enabled:profile?.enabled===true,alias:profile?.alias||""},
      templates:templates.map(t=>({id:t.id,title:t.title,category:t.category,published:t.published===true})),
      projects:projects.filter(p=>!isTrashed(p)&&p.created_by_id===userId).map(p=>({id:p.id,title:p.title||"Sans titre"})),
      liked:reactions.map(r=>r.template_id),
    };
  });

export const setCommunityProfile = createServerFn({method:"POST"}).middleware([requireUser])
  .validator(z.object({enabled:z.boolean(),alias:z.string().trim().max(40)}))
  .handler(async ({data,context})=>{
    if(data.enabled && (data.alias.length<2 || /[@<>]/.test(data.alias))) throw denied("Choisissez un pseudonyme public de 2 à 40 caractères, sans adresse e-mail.");
    const e=entities(context),userId=context.user.id,existing=await profileFor(e,userId);
    const patch={user_id:userId,alias:data.enabled?data.alias:existing?.alias||"",enabled:data.enabled};
    if(existing) await e.CommunityProfile.update(existing.id,patch);
    else await e.CommunityProfile.create(patch);
    // Désactiver le profil retire les publications. Une réactivation ne les republie pas automatiquement.
    if(!data.enabled){
      const templates=await all(e.CommunityTemplate,{author_id:userId,published:true});
      await Promise.all(templates.map(t=>e.CommunityTemplate.update(t.id,{published:false})));
    }
    return {enabled:data.enabled};
  });

export const publishCommunityTemplate = createServerFn({method:"POST"}).middleware([requireUser])
  .validator(z.object({projectId:id,title:z.string().trim().min(1).max(120),description:z.string().trim().max(500),category,confirmed:z.literal(true)}))
  .handler(async ({data,context})=>{
    const e=entities(context),userId=context.user.id;
    const p=await profileFor(e,userId);
    if(!p?.enabled) throw denied("Activez d’abord votre profil public.");
    const project=await context.getBase44().entities.Project.get(data.projectId);
    if(!project || project.created_by_id!==userId || isTrashed(project)) throw denied("Ce support ne vous appartient pas ou est supprimé.");
    const content=safeSnapshot(project.content);
    const existing=await find(e.CommunityTemplate,{author_id:userId,source_project_id:project.id});
    const patch={author_id:userId,source_project_id:project.id,title:data.title,description:data.description,category:data.category,content,published:true};
    if(existing) await e.CommunityTemplate.update(existing.id,patch);
    else {
      const owned=await all(e.CommunityTemplate,{author_id:userId});
      if(owned.length>=30) throw denied("Limite temporaire : 30 modèles par compte.");
      await e.CommunityTemplate.create(patch);
    }
    return {published:true};
  });

export const unpublishCommunityTemplate = createServerFn({method:"POST"}).middleware([requireUser])
  .validator(z.object({templateId:id}))
  .handler(async ({data,context})=>{
    const e=entities(context),t=await find(e.CommunityTemplate,{id:data.templateId,author_id:context.user.id});
    if(!t) throw denied("Modèle introuvable.");
    await e.CommunityTemplate.update(t.id,{published:false});
    return {published:false};
  });

export const likeCommunityTemplate = createServerFn({method:"POST"}).middleware([requireUser])
  .validator(z.object({templateId:id,liked:z.boolean()}))
  .handler(async ({data,context})=>{
    const e=entities(context),t=await publishedTemplate(e,data.templateId);
    const query={template_id:t.id,user_id:context.user.id,kind:"like"};
    const existing=await all(e.CommunityReaction,query);
    if(data.liked && !existing.length) await e.CommunityReaction.create(query);
    if(!data.liked) await Promise.all(existing.map(r=>e.CommunityReaction.delete(r.id)));
    return {liked:data.liked};
  });

export const useCommunityTemplate = createServerFn({method:"POST"}).middleware([requireUser])
  .validator(z.object({templateId:id}))
  .handler(async ({data,context})=>{
    const e=entities(context),t=await publishedTemplate(e,data.templateId);
    const base44=context.getBase44(),userId=context.user.id,doc=safeSnapshot(t.content);
    const {limits,usage}=await buildEntitlements(base44,userId);
    const pages=doc.pages.length;
    const objects=doc.pages.reduce((n,p)=>n+(Array.isArray(p.elements)?p.elements.length:0),0);
    const layers=doc.pages.reduce((n,p)=>n+(Array.isArray(p.layers)?p.layers.length:0),0);
    if(limits.projects>=0&&usage.projects>=limits.projects || limits.pages_per_project>=0&&pages>limits.pages_per_project || limits.objects_per_project>=0&&objects>limits.objects_per_project || limits.layers_per_project>=0&&layers>limits.layers_per_project) throw denied("Ce modèle dépasse les limites de votre offre.");
    const project=await base44.entities.Project.create({title:t.title,description:"",subject:"",folder:"",content:doc,page_count:pages,cover_color:"#2475ED",deleted_at:"",share_mode:"none",allow_copy:true});
    // Une utilisation = un compte ayant créé une copie. Les compteurs ne
    // peuvent pas être gonflés en répétant l'action avec le même compte.
    try{
      const query={template_id:t.id,user_id:userId,kind:"use"};
      if(!await find(e.CommunityReaction,query)) await e.CommunityReaction.create(query);
    }catch{ /* la copie créée reste utilisable même si le compteur échoue */ }
    return {id:project.id};
  });

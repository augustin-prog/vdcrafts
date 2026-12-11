import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { componentSnapshot,MAX_COMPONENTS } from "@/lib/editor/personalComponents";
const entity=context=>context.getBase44().asServiceRole.entities.PersonalComponent;
const id=z.string().min(1).max(100);
const owned=async(context,id)=>{
 const record=await entity(context).get(id);
 if(!record||record.id!==id||record.owner_id!==context.user.id)throw Object.assign(new Error("Composant introuvable."),{status:404});
 return record;
};
const snapshot=z.custom(value=>{try{componentSnapshot(value);return true;}catch{return false;}},{message:"Sélection invalide ou non prise en charge (100 ko maximum)."});
export const listPersonalComponents=createServerFn({method:"GET"}).middleware([requireUser]).handler(async({context})=>{
 const result=await entity(context).filter({owner_id:context.user.id},{sort:"-created_date",limit:MAX_COMPONENTS,fields:["id","owner_id","title","object_count"]});
 const records=Array.isArray(result)?result:result?.items;
 if(!Array.isArray(records))throw Error("Bibliothèque indisponible.");
 return records.filter(r=>r.owner_id===context.user.id).map(r=>({id:r.id,title:r.title,objectCount:r.object_count}));
});
export const savePersonalComponent=createServerFn({method:"POST"}).middleware([requireUser]).validator(z.object({title:z.string().trim().min(1).max(100),elements:snapshot}).strict()).handler(async({context,data})=>{
 const e=entity(context),owner_id=context.user.id,content=componentSnapshot(data.elements);
 const count=await e.count({owner_id});
 if(!Number.isSafeInteger(count)||count<0)throw Error("Impossible de vérifier le quota de la bibliothèque.");
 if(count>=MAX_COMPONENTS)throw Error("Bibliothèque pleine : 50 composants maximum.");
 const record=await e.create({owner_id,title:data.title,content,object_count:content.elements.length});
 return {id:record.id};
});
export const readPersonalComponent=createServerFn({method:"POST"}).middleware([requireUser]).validator(z.object({id}).strict()).handler(async({context,data})=>{
 const r=await owned(context,data.id);
 return componentSnapshot(r.content?.elements);
});
export const deletePersonalComponent=createServerFn({method:"POST"}).middleware([requireUser]).validator(z.object({id}).strict()).handler(async({context,data})=>{
 const r=await owned(context,data.id);await entity(context).delete(r.id);return {ok:true};
});

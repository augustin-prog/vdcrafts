import { ownedProjectQuery, ownsProject } from "../project-security.js";
import { activeProjectQuery, isTrashed } from "../trash.js";

// Only plain text snapshots are supported. No remote file, code or nested link is copied.
const id = value => typeof value==="string" && value.length>0 && value.length<=100;
export const MAX_CONNECT_TEXT=20000;
export function validConnectSource(value) {
 return !!value && id(value.projectId) && id(value.pageId) && id(value.elementId);
}
export function withoutConnectSource(element) {
 const {connectSource,...rest}=element;
 return rest;
}
function allowedText(element) {
 return element?.type==="text" && id(element.id) && typeof element.text==="string" && element.text.length<=MAX_CONNECT_TEXT;
}
export function listConnectTextEntries(doc) {
 const items=[];let limited=false;
 for(const p of Array.isArray(doc?.pages)?doc.pages:[]){
  if(!id(p?.id))continue;
  for(const e of Array.isArray(p.elements)?p.elements:[]){
   if(!allowedText(e))continue;
   if(items.length>=200){limited=true;break;}
   items.push({pageId:p.id,elementId:e.id,pageName:String(p.name||"").slice(0,120),name:String(e.name||"").slice(0,120),preview:e.text.slice(0,80)});
  }
  if(limited)break;
 }
 return {items,limited};
}
export function connectTextSnapshot(doc,source) {
 if(!validConnectSource(source))throw new Error("Source invalide.");
 const pages=(Array.isArray(doc?.pages)?doc.pages:[]).filter(p=>p?.id===source.pageId);
 if(pages.length!==1)throw new Error("Source indisponible.");
 const elements=(Array.isArray(pages[0].elements)?pages[0].elements:[]).filter(e=>e?.id===source.elementId);
 if(elements.length!==1||!allowedText(elements[0]))throw new Error("Source indisponible.");
 return {text:elements[0].text};
}
export function applyConnectText(element,source,snapshot) {
 if(element?.type!=="text"||element.locked||!validConnectSource(source)||typeof snapshot?.text!=="string"||snapshot.text.length>MAX_CONNECT_TEXT)throw new Error("Synchronisation impossible.");
 return {...element,text:snapshot.text,connectSource:{projectId:source.projectId,pageId:source.pageId,elementId:source.elementId}};
}

// The picker reads metadata only, not up to 50 potentially large documents.
export async function listConnectProjectSummaries(entity,userId,skip) {
 const result=await entity.filter({$and:[ownedProjectQuery(userId),activeProjectQuery()]},{sort:"-updated_date",skip,limit:50,fields:["id","owner_id","created_by_id","title","deleted_at"]});
 const rows=Array.isArray(result)?result:result?.items;
 if(!Array.isArray(rows)||rows.length>50)throw new Error("Liste indisponible.");
 return {items:rows.filter(p=>ownsProject(p,userId)&&!isTrashed(p)&&id(p.id)).map(p=>({id:p.id,title:String(p.title||"").slice(0,200)})),more:rows.length===50};
}

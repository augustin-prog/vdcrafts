import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getOwnedProject, listOwnedProjects } from "@/lib/project-access.server";
import { isTrashed } from "@/lib/trash";
import { listConnectTextEntries, connectTextSnapshot } from "./editor/connect.js";

const id=z.string().min(1).max(100);
const source=z.object({projectId:id,pageId:id,elementId:id}).strict();
async function ownedActive(context,projectId) {
 const project=await getOwnedProject(context.getBase44(),context.user.id,projectId);
 if(isTrashed(project))throw Object.assign(new Error("Source indisponible."),{status:403});
 return project;
}
export const listConnectProjects=createServerFn({method:"POST"}).middleware([requireUser])
 .validator(z.object({skip:z.number().int().min(0).max(100000)}).strict())
 .handler(async({data,context})=>{
  const rows=await listOwnedProjects(context.getBase44(),context.user.id,{skip:data.skip,limit:50});
  return {items:rows.filter(p=>!isTrashed(p)).map(p=>({id:p.id,title:String(p.title||"").slice(0,200)})),more:rows.length===50};
 });
export const listConnectTexts=createServerFn({method:"POST"}).middleware([requireUser])
 .validator(z.object({projectId:id}).strict()).handler(async({data,context})=>listConnectTextEntries((await ownedActive(context,data.projectId)).content));
export const readConnectText=createServerFn({method:"POST"}).middleware([requireUser])
 .validator(source).handler(async({data,context})=>connectTextSnapshot((await ownedActive(context,data.projectId)).content,data));

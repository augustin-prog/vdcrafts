import {checkedRows} from "./access-checks.js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { GUIDES } from "@/lib/guides";
export const getLearningProgress = createServerFn({method:"GET"}).middleware([requireUser]).handler(async({context})=>{
 const e=context.getBase44().asServiceRole.entities.LearningProgress;
 const data=checkedRows(await e.filter({user_id:context.user.id},{limit:500}),{user_id:context.user.id});
 return data.map(({slug,favorite,visited})=>({slug,favorite:favorite===true,visited:visited===true}));
});
export const saveLearningProgress = createServerFn({method:"POST"}).middleware([requireUser]).validator(z.object({slug:z.string().max(120),favorite:z.boolean().optional(),visited:z.literal(true).optional()}).strict()).handler(async({context,data})=>{
 if(!GUIDES.some(g=>g.lesson&&g.slug===data.slug))throw new Error("Unknown lesson");
 const e=context.getBase44().asServiceRole.entities.LearningProgress;
 const key={user_id:context.user.id,slug:data.slug};
 const found=checkedRows(await e.filter(key,{limit:1}),key)[0];
 const patch={...(data.favorite!==undefined?{favorite:data.favorite}:{}),...(data.visited?{visited:true}:{})};
 if(found)await e.update(found.id,patch);else await e.create({...key,...patch});
 return {ok:true};
});

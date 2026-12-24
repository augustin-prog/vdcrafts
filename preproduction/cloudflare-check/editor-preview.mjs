/* global URL, Response, Request, Headers */
import {PROJECT_API_PATH,serveSupabaseProjectApi} from "../../src/lib/supabase-project-api.server.js";
const URL_EXPECTED="https://rxfioomvggnjixyezfrp.supabase.co";
const ACCOUNTS=Object.freeze({
  "test-a@example.com":"196b6c0f-5554-4385-aa13-0a89d3641ffa",
  "test-b@example.com":"828b2856-d98a-4ccc-adc3-186fe8d1f1f5"
});
const PREFIX="[PRÉPROD] ";
const UUID=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const titleAllowed=title=>typeof title==="string"&&title.startsWith(PREFIX)&&title.trim().length>PREFIX.trim().length&&title.length<=200;
export const previewScope=Object.freeze({
  allowsUpload:true,
  allowsLibrary:true,
  allowsProject:p=>!!p&&UUID.test(p.id)&&titleAllowed(p.title)&&p.share_mode==="none",
  allowsCommand:command=>{
    if(!command||!["create","save","trash","restore"].includes(command.action))return false;
    if(command.action!=="create"&&!UUID.test(command.id||""))return false;
    if(command.action==="create"&&!titleAllowed(command.metadata?.title))return false;
    if(command.metadata&&Object.keys(command.metadata).some(k=>k!=="title"))return false;
    if(command.metadata&&Object.hasOwn(command.metadata,"title")&&!titleAllowed(command.metadata.title))return false;
    return true;
  }
});
export const previewAccount=identity=>!!identity&&Object.hasOwn(ACCOUNTS,identity.email)&&ACCOUNTS[identity.email]===identity.id;
export async function editorPreview(request,env,pub){
  const u=new URL(request.url);
  if(u.pathname===PROJECT_API_PATH){
    if(!pub||pub.url!==URL_EXPECTED)return Response.json({code:"DATA_UNAVAILABLE"},{status:503,headers:{"Cache-Control":"no-store"}});
    return serveSupabaseProjectApi(request,{url:pub.url,publishableKey:pub.key,secretKey:env.SUPABASE_SECRET_KEY},{allowAccount:previewAccount,scope:previewScope});
  }
  if(u.pathname!=="/editor-preview/"&&u.pathname!=="/favicon.png"&&!/^\/editor-preview\/assets\/[a-zA-Z0-9_.-]+$/.test(u.pathname))return null;
  if(request.method!=="GET"&&request.method!=="HEAD")return new Response("Method Not Allowed",{status:405});
  if(!env.EDITOR_ASSETS)return new Response("Preview unavailable",{status:503});
  const path=u.pathname==="/editor-preview/"?"/index.html":u.pathname==="/favicon.png"?"/favicon.png":u.pathname.slice("/editor-preview".length);
  u.pathname=path;u.search="";u.hash="";
  const result=await env.EDITOR_ASSETS.fetch(new Request(u,{method:request.method}));
  const headers=new Headers(result.headers);
  headers.set("Cache-Control","no-store");
  headers.set("X-Content-Type-Options","nosniff");
  headers.set("X-Frame-Options","DENY");
  headers.set("X-Robots-Tag","noindex, nofollow");
  headers.set("Referrer-Policy","no-referrer");
  headers.set("Content-Security-Policy","default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' blob: data: "+URL_EXPECTED+" https://cdn.jsdelivr.net https://raw.githubusercontent.com; worker-src 'self' blob:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
  return new Response(result.body,{status:result.status,headers});
}

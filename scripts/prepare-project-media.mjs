// Offline-only migration preparation. Never uploads, queries or changes an app.
// A source URI must belong to this exact app and the effective legacy owner.
import {createHash} from 'node:crypto';
import {boundedContentBytes,contentCounts} from '../src/lib/project-security.js';
import {makeProjectFileReference,parseProjectFileReference} from '../src/lib/supabase-project-file-reference.js';
import {rasterDimensions} from '../src/lib/supabase-project-upload.server.js';

const ID=/^[A-Za-z0-9_-]{1,80}$(?![\s\S])/;
const FILE=/^[A-Za-z0-9_-]{1,180}\.(png|jpe?g|webp)$(?![\s\S])/i;
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const fail=()=>{throw new Error('Unresolved or unsafe legacy project media');};
function fileUuid(projectId,uri,digest){
  // Deterministic, project-scoped UUIDv8 from a domain-separated digest.
  const b=createHash('sha256').update(JSON.stringify(['vdcrafts-migration-v1',projectId,uri,digest])).digest().subarray(0,16);
  b[6]=(b[6]&15)|128;b[8]=(b[8]&63)|128;
  const h=b.toString('hex'); return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
}
export function prepareProjectMedia(project,appId,resolveFile){
  const owner=project?.owner_id||project?.created_by_id;
  if(!ID.test(project?.id||'')||!ID.test(owner||'')||!ID.test(appId||'')||typeof resolveFile!=='function')fail();
  boundedContentBytes(project.content);
  const content=structuredClone(project.content);
  const files=new Map();let references=0;
  const prefix=`mp/private/${appId}/app-users/${owner}/`;
  const legitimate=new Set();
  for(const page of content.pages??[]){
    if(!Array.isArray(page?.elements??[]))fail();
    for(const element of page.elements??[]){
      if(!element||typeof element!=='object')fail();
      if(!element.fileUri)continue;
      if(element.type!=='image'||typeof element.fileUri!=='string'||!element.fileUri.startsWith(prefix)||element.src)fail();
      const uri=element.fileUri,name=uri.slice(prefix.length),match=FILE.exec(name);
      if(!match)fail();
      let file=files.get(uri);
      if(!file){
        const source=resolveFile(name);
        if(!(source?.bytes instanceof Uint8Array)||source.bytes.length<1||source.bytes.length>10_000_000||typeof source.sha256!=='string'||sha(source.bytes)!==source.sha256)fail();
        const ext=match[1].toLowerCase().replace(/^jpeg$/,'jpg');
        const mime=({png:'image/png',jpg:'image/jpeg',webp:'image/webp'})[ext];
        if(!rasterDimensions(source.bytes,mime))fail();
        const ref=makeProjectFileReference(project.id,fileUuid(project.id,uri,source.sha256)+'.'+ext);
        file=Object.freeze({sourceName:name,sha256:source.sha256,bytes:source.bytes.length,mime,reference:ref,storagePath:parseProjectFileReference(ref).path});
        files.set(uri,file);
      }
      element.fileUri=file.reference;element.src='';legitimate.add(element);references++;
    }
  }
  // No legacy private path / signed token / unexpected file key in any other part of the tree.
  const stack=[content];
  while(stack.length){
    const value=stack.pop();
    if(!value||typeof value!=='object')continue;
    for(const [key,child] of Object.entries(value)){
      if((key==='file_uri'||key==='fileUri')&&child&&!legitimate.has(value))fail();
      if(typeof child==='string'&&(/mp\/private\/|media\.base44\.com\/images\/private\/|vdcrafts-file:/i.test(child))&&!(key==='fileUri'&&legitimate.has(value)))fail();
      if(child&&typeof child==='object')stack.push(child);
    }
  }
  const bytes=boundedContentBytes(content),{pages}=contentCounts(content);
  return {project:{...project,content,content_bytes:bytes,page_count:pages},files:[...files.values()],references};
}

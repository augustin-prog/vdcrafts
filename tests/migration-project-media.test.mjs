import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {prepareProjectMedia} from '../scripts/prepare-project-media.mjs';
const img=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAMCAIAAADkharWAAAAF0lEQVR4nGOUq3nAQApgIkn1qIYRpAEAfosBkomfPOkAAAAASUVORK5CYII=','base64');
const digest=createHash('sha256').update(img).digest('hex');
const src='mp/private/app/app-users/legacyowner/test.png';
const image={type:'image',fileUri:src,src:''};
const project={id:'project-a',owner_id:'legacyowner',created_by_id:'different',content:{pages:[{elements:[image],layers:[]}]},content_bytes:null,page_count:1};
const resolve=name=>{assert.equal(name,'test.png');return {bytes:img,sha256:digest};};
test('rewrite only owner-scoped legacy raster, stable mapping, exact bytes and no source mutation',()=>{
 const a=prepareProjectMedia(project,'app',resolve),b=prepareProjectMedia(project,'app',resolve);
 assert.deepEqual(a,b);assert.equal(a.files.length,1);assert.equal(a.references,1);assert.equal(a.files[0].sha256,digest);
 assert.match(a.files[0].reference,/^vdcrafts-file:project-a\//);assert.equal(a.project.content.pages[0].elements[0].fileUri,a.files[0].reference);
 assert.equal(a.project.content_bytes,Buffer.byteLength(JSON.stringify(a.project.content)));assert.equal(project.content.pages[0].elements[0].fileUri,src);
 const other=prepareProjectMedia({...project,id:'project-b'},'app',resolve);assert.notEqual(a.files[0].storagePath,other.files[0].storagePath);
});
test('effective-owner fallback, no files, duplicate references and recomputed dimensions',()=>{
 const p={...project,owner_id:'',created_by_id:'legacyowner',content:{pages:[{elements:[{...image},{...image}],layers:[]}]}};
 const a=prepareProjectMedia(p,'app',resolve);assert.equal(a.references,2);assert.equal(a.files.length,1);
 const empty=prepareProjectMedia({...project,content:{pages:[]},page_count:123},'app',()=>{throw Error()});assert.equal(empty.files.length,0);assert.equal(empty.project.page_count,0);
});
test('reject foreign paths, traversal, missing files, bad digest, unsupported type or hidden file references',()=>{
 const withImage=i=>({...project,content:{pages:[{elements:[i]}]}});
 for(const uri of [src.replace('legacyowner','foreign'),src.replace('app/','foreign/'),src.replace('test.png','../test.png'),src+'?token=123',src.replace('test.png','test.svg')])assert.throws(()=>prepareProjectMedia(withImage({...image,fileUri:uri}),'app',resolve));
 for(const r of [()=>null,()=>({bytes:img,sha256:'bad'}),()=>({bytes:Buffer.from('bad'),sha256:createHash('sha256').update('bad').digest('hex')})])assert.throws(()=>prepareProjectMedia(project,'app',r));
 for(const i of [{...image,type:'text'},{...image,src:'https://example.test/other'}])assert.throws(()=>prepareProjectMedia(withImage(i),'app',resolve));
 assert.throws(()=>prepareProjectMedia({...project,content:{...project.content,hidden:{file_uri:src}}},'app',resolve));
});

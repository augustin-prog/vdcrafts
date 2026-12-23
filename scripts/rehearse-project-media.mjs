// Local helper invoked by rehearse-project-media.py; no network or data output.
import {readFileSync,realpathSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {prepareProjectMedia} from './prepare-project-media.mjs';
try {
  const {projects,appId,directory,hashes}=JSON.parse(readFileSync(0,'utf8'));
  const folder=realpathSync(join(directory,'media-prive'));
  const paths=new Set();const counts={projects:0,private_files:0,references:0,missing_content_bytes_recalculated:0,content_bytes_updated:0,page_counts_updated:0};
  for(const row of projects){
    const result=prepareProjectMedia(row,appId,name=>{
      const key='media-prive/'+name,path=realpathSync(join(folder,name));
      if(dirname(path)!==folder||!Object.hasOwn(hashes,key))throw Error();
      return {bytes:readFileSync(path),sha256:hashes[key]};
    });
    counts.projects++;
    if(row.content_bytes===''||row.content_bytes==null)counts.missing_content_bytes_recalculated++;
    if(String(result.project.content_bytes)!==String(row.content_bytes))counts.content_bytes_updated++;
    if(String(result.project.page_count)!==String(row.page_count))counts.page_counts_updated++;
    counts.references+=result.references;
    for(const file of result.files){if(paths.has(file.storagePath))throw Error();paths.add(file.storagePath);counts.private_files++;}
  }
  console.log(JSON.stringify(counts));
}catch{console.error('Media planning failed; no data was written.');process.exitCode=1;}

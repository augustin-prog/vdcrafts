// Canonical opaque reference saved in project JSON. This is not a URL that
// the browser can navigate to and contains neither a signed link nor a key.
const PROJECT_ID=/^[A-Za-z0-9_-]{1,80}$(?![\s\S])/;
const FILE_ID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(?:png|jpg|webp)$(?![\s\S])/;
const TYPES=Object.freeze({png:"image/png",jpg:"image/jpeg",webp:"image/webp"});
export function makeProjectFileReference(projectId,fileId){
  if(typeof projectId!=="string"||!PROJECT_ID.test(projectId)||typeof fileId!=="string"||!FILE_ID.test(fileId))
    throw Object.assign(new Error("Invalid file reference"),{status:400,code:"INVALID_INPUT"});
  return "vdcrafts-file:"+projectId+"/"+fileId;
}
export function parseProjectFileReference(reference){
  if(typeof reference!=="string"||!reference.startsWith("vdcrafts-file:")||reference.length>140)
    throw Object.assign(new Error("Invalid file reference"),{status:400,code:"INVALID_INPUT"});
  const [projectId,fileId,...extra]=reference.slice("vdcrafts-file:".length).split("/");
  if(extra.length||makeProjectFileReference(projectId,fileId)!==reference)
    throw Object.assign(new Error("Invalid file reference"),{status:400,code:"INVALID_INPUT"});
  return Object.freeze({projectId,fileId,mime:TYPES[fileId.split(".").pop()],
    path:"projects/"+projectId+"/"+fileId});
}

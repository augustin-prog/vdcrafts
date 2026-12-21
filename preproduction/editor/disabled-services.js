// Preview does not call Base44 or any production integration.
const disabled=async()=>{throw new Error("Fonction indisponible dans cet éditeur de préproduction.");};
export const useServerFn=fn=>fn;
export const updateProjectMetadata=disabled;
export const formatPresentationWithAI=disabled;
export const listPersonalComponents=disabled;
export const savePersonalComponent=disabled;
export const readPersonalComponent=disabled;
export const deletePersonalComponent=disabled;
export const useAuth=()=>({user:null,isLoadingAuth:false});
export const base44=Object.freeze({integrations:Object.freeze({Core:Object.freeze({UploadPrivateFile:disabled,CreateFileSignedUrl:disabled})})});

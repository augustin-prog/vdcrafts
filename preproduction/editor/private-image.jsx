import {createContext,useCallback,useContext,useEffect,useState} from "react";
export const FileContext=createContext(null);
export function useFileImage(fileUri,fallback=""){
  const scope=useContext(FileContext);
  const [result,setResult]=useState(null),[retry,setRetry]=useState(0);
  useEffect(()=>{
    if(!fileUri||!scope)return;
    const controller=new AbortController();let url;
    (async()=>{
      try{
        if(!fileUri.startsWith("vdcrafts-file:"+scope.id+"/"))throw new Error("Wrong file");
        const blob=await scope.api.file(scope.id,fileUri,controller.signal);
        if(controller.signal.aborted)return;
        url=URL.createObjectURL(blob);
        setResult({fileUri,scope,retry,url,status:"ready"});
      }catch{if(!controller.signal.aborted)setResult({fileUri,scope,retry,url:"",status:"error"});}
    })();
    return ()=>{controller.abort();if(url)URL.revokeObjectURL(url);};
  },[fileUri,scope,retry]);
  if(!fileUri){const url=/^data:image\/(?:png|jpeg|webp|svg\+xml);/i.test(fallback)?fallback:"";return{url,status:url?"ready":"error",retryCount:0};}
  const current=result?.fileUri===fileUri&&result?.scope===scope&&result?.retry===retry;
  return {url:current?result.url:"",status:current?result.status:"pending",retryCount:retry,retryImage:()=>setRetry(n=>n+1)};
}
export const useFileUrl=(fileUri,fallback)=>useFileImage(fileUri,fallback).url;
export default useFileUrl;

export function useImageUpload(){
  const scope=useContext(FileContext);
  const upload=useCallback(({file})=>scope.api.upload(scope.id,file),[scope]);
  return scope?upload:null;
}

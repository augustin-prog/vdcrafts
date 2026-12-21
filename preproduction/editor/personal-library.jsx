import {useContext,useMemo} from "react";
import {FileContext} from "./private-image";
export function usePersonalLibrary(){
  const scope=useContext(FileContext);
  return useMemo(()=>scope?{
    isAuthenticated:true,user:{id:"isolated-preview-account"},
    list:()=>scope.api.library({action:"list"}),
    save:({data})=>scope.api.library({action:"save",title:data.title,elements:data.elements}),
    read:({data})=>scope.api.library({action:"read",id:data.id}),
    remove:({data})=>scope.api.library({action:"delete",id:data.id})
  }:{isAuthenticated:false,user:null},[scope]);
}

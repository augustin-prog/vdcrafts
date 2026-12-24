// Production uses the existing Base44 server functions. Preview overrides this
// module at build time with its isolated Supabase transport.
import {useServerFn} from "@tanstack/react-start";
import {useAuth} from "@/lib/AuthContext";
import {listPersonalComponents,savePersonalComponent,readPersonalComponent,deletePersonalComponent} from "@/lib/personal-component-fns";
export function usePersonalLibrary(){
  const {isAuthenticated,user}=useAuth();
  const list=useServerFn(listPersonalComponents),save=useServerFn(savePersonalComponent),read=useServerFn(readPersonalComponent),remove=useServerFn(deletePersonalComponent);
  return {isAuthenticated,user,list,save,read,remove};
}

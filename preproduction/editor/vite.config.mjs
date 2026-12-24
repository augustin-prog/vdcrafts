/* global URL */
import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";
import {fileURLToPath} from "node:url";
const here=fileURLToPath(new URL(".",import.meta.url));
const root=fileURLToPath(new URL("../../",import.meta.url));
export default defineConfig({
  root:here,base:"/editor-preview/",publicDir:false,envPrefix:"VDCRAFTS_PREVIEW_PUBLIC_",
  plugins:[react(),{name:"preview-no-production-code",generateBundle(){
    for(const id of this.getModuleIds()){
      if(/node_modules[\\/]@base44[\\/]|\.server\.[jt]sx?$|[\\/]src[\\/]api[\\/]base44Client/.test(id))throw Error("Production dependency in preview: "+id);
    }
  }}],
  resolve:{alias:[
    ...["@tanstack/react-start","@/lib/project-fns","@/lib/ai-presentation-fns","@/lib/personal-component-fns","@/api/base44Client","@/lib/AuthContext"].map(find=>({find,replacement:here+"disabled-services.js"})),
    {find:"@/lib/editor/useFileUrl",replacement:here+"private-image.jsx"},
    {find:"@/lib/editor/useImageUpload",replacement:here+"private-image.jsx"},
    {find:"@/lib/editor/usePersonalLibrary",replacement:here+"personal-library.jsx"},
    {find:"@",replacement:root+"src"}
  ]},
  css:{postcss:root},
  build:{outDir:here+"dist",emptyOutDir:true,sourcemap:false}
});

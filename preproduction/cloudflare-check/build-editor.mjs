/* global URL, process */
import {copyFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../../",import.meta.url));
function run(command,args){
  const r=spawnSync(command,args,{cwd:root,stdio:"inherit",env:{...process.env}});
  if(r.error||r.status!==0)throw new Error("Editor compilation failed");
}
run("npm",["ci","--no-audit","--no-fund"]);
run(process.execPath,["node_modules/vite/bin/vite.js","build","--config","preproduction/editor/vite.config.mjs"]);
copyFileSync(root+"public/favicon.png",root+"preproduction/editor/dist/favicon.png");

import { boundedContentBytes } from "./project-security.js";
// Legacy projects may still contain private source identifiers. Never share them.
function withoutConnectSource(element) {
 const {connectSource,...rest}=element;
 return rest;
}

// Keep the shared document compatible with presentation/duplication; exclude
// presenter-only notes and saved style samples that may contain private text.
export function sharedDocument(content){
 try { boundedContentBytes(content); } catch { return null; }
 const settings=content.settings;
 if(!settings||![settings.width,settings.height].every(n=>Number.isFinite(n)&&n>0)||!Array.isArray(content.pages)||!content.pages.length)return null;
 if(!content.pages.every(p=>p&&Array.isArray(p.layers)&&Array.isArray(p.elements)&&p.layers.every(l=>l&&typeof l.id==="string")&&p.elements.every(e=>e&&typeof e.id==="string")))return null;
 return {...content,styles:[],pages:content.pages.map(p=>({...p,notes:"",elements:p.elements.map(withoutConnectSource)}))};
}

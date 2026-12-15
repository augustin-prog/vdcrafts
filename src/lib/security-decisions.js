// Pure access decisions. Identity comes exclusively from the authenticated provider.
export function sharedLinkStatus(items, token, now=Date.now()) {
 if(!Array.isArray(items)||items.length!==1)return {status:"invalid"};
 const p=items[0];
 if(!p||p.share_token!==token||!["view","present","edit"].includes(p.share_mode)||p.deleted_at)return {status:"invalid"};
 if(p.share_expires_at!=null&&p.share_expires_at!==""){
  if(typeof p.share_expires_at!=="string")return {status:"expired"};
  const expires=Date.parse(p.share_expires_at);
  if(!Number.isFinite(expires)||now>=expires)return {status:"expired"};
 }
 const raw=p.share_viewers;
 if(raw==null)return {status:"allowed",viewers:[]};
 if(!Array.isArray(raw)||raw.length>20)return {status:"restricted"};
 const viewers=[];
 for(const item of raw){
  if(typeof item!=="string"||item.length>254)return {status:"restricted"};
  const email=item.trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return {status:"restricted"};
  viewers.push(email);
 }
 return {status:"allowed",viewers};
}
export function canViewRestrictedLink(user,viewers){
 return typeof user?.id==="string"&&user.id.length>0&&user.email_verified!==false&&typeof user.email==="string"&&viewers.includes(user.email.trim().toLowerCase());
}
export function publicAlias(raw){
 if(typeof raw!=="string"||raw.length>120)return null;
 const value=raw.normalize("NFC").trim();
 const size=Array.from(value).length;
 if(size<2||size>40||/[@<>\p{Cc}\p{Cf}]/u.test(value)||!/[\p{L}\p{N}\p{S}]/u.test(value))return null;
 return value;
}

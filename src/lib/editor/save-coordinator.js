// Limit autosave request frequency and retain only the latest dirty revision.
export const SAVE_INTERVAL_MS = 5000;

export function isSaveRateLimit(error) {
  return Number(error?.status ?? error?.statusCode ?? error?.response?.status) === 429 ||
    /\brate limit exceeded\b|\btoo many requests\b/i.test(String(error?.message ?? ""));
}

export function createSaveCoordinator({read,write,onSaving,onSaved,onError,now=()=>Date.now(),sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))}) {
  let running=null, requested=false, lastStart=-Infinity;
  async function attempt() {
    const delay=Math.max(0,lastStart+SAVE_INTERVAL_MS-now());
    if(delay)await sleep(delay);
    const snapshot=read();
    if(!snapshot)return true;
    lastStart=now();
    onSaving();
    await write(snapshot);
    onSaved(snapshot);
    return true;
  }
  async function drain() {
    while(requested){
      requested=false;
      if(!read())continue;
      try{
        await attempt();
      }catch(error){
        if(isSaveRateLimit(error)){
          // One bounded retry only, using the newest dirty snapshot.
          try{await sleep(SAVE_INTERVAL_MS);await attempt();continue;}
          catch(retryError){error=retryError;}
        }
        requested=false;
        onError(error);
        return false;
      }
    }
    return true;
  }
  return {
    request(){
      requested=true;
      if(!running)running=drain().finally(()=>{running=null;});
      return running;
    }
  };
}

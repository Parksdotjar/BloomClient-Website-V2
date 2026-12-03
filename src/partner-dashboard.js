const main = document.querySelector(".partner-studio-web");
let cleanup, activeKey, controller, displayedAccount;
function message(text) {
  const p=document.createElement("p"); p.setAttribute("role","status"); p.textContent=text;
  main.replaceChildren(p); return p;
}
function clear() {
  cleanup?.(); cleanup=undefined; activeKey=undefined;
}
async function open() {
  controller?.abort(); controller=new AbortController();
  const {signal}=controller;
  const url=new URL(location.href);
  const player=url.searchParams.get("player");
  try {
    const response=await fetch("/v1/partner/session"+(player?"?player="+encodeURIComponent(player):""),{signal,cache:"no-store",credentials:"same-origin"});
    if (signal.aborted) return;
    if (response.status===401) {clear();location.replace("/signin/?returnTo="+encodeURIComponent(url.pathname+url.search));return;}
    if (response.status===403) {clear();message("Partner access is required for this workspace.");return;}
    if (!response.ok) throw Error("Partner Studio is unavailable.");
    const session=await response.json();
    if(signal.aborted)return;
    if (displayedAccount && displayedAccount!==session.accountId) {
      clear();
      main.replaceChildren();
      location.reload();
      return;
    }
    displayedAccount=session.accountId;
    const available=(session.players || []).filter(p=>p.canOpenStudio);
    if (session.requiresPlayerSelection && !player && available.length) {
      clear();message("Choose the Minecraft player to use in Partner Studio.");
      for (const choice of available) {
        const a=document.createElement("a");a.className="partner-player-choice";a.textContent=choice.name;
        a.href=url.pathname+"?player="+encodeURIComponent(choice.uuid);main.append(a);
      }
      return;
    }
    if(!session.canOpenStudio || !session.accountId) {
      clear();
      message(session.players?.length ? "Partner access is required for this workspace." : "Link a Minecraft player with Partner access to open this workspace.");
      return;
    }
    const key=session.accountId+"/"+session.uuid;
    if(key===activeKey)return;
    clear();
    const bundle=new URL("/partner-studio/studio.js",location.origin).href;
    const {mountPartnerStudio}=await import(/* @vite-ignore */ bundle);
    if(signal.aborted)return;
    const host=document.createElement("div");
    main.replaceChildren(host);
    cleanup=mountPartnerStudio(host,{accountId:session.accountId,player:session.uuid,destination:"Partner page"});
    activeKey=key;
  } catch (error) {
    if(signal.aborted)return;
    clear();message("Couldn’t open Partner Studio.");
    const retry=document.createElement("button");retry.textContent="Retry";retry.onclick=open;main.append(retry);
  }
}
window.addEventListener("pageshow",open);
window.addEventListener("focus",open);
window.addEventListener("pagehide",()=>{controller?.abort();clear();});

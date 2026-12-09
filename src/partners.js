import { showApplication } from "./partner-application.js";
import { partnerSocialLink, useFallbackSocialIcon } from "./partner-social-link.ts";

const root = document.querySelector(".partner-page");
const studioPreview = import.meta.env.MODE === "studio-profile";
const validHandle = /^[a-z0-9][a-z0-9_-]{0,31}$/i;
const itemId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
let load, refreshDirectory, profileRevision;

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function link(text, href, cls) {
  const node = el("a", text, cls);
  node.href = href;
  return node;
}
function button(text, act, cls) {
  const node = el("button", text, cls);
  node.type = "button";
  node.addEventListener("click", act);
  return node;
}
function mediaUrl(value) {
  if (typeof value !== "string" || !value) return "";
  if (studioPreview && /^data:image\/(?:png|jpeg|webp);base64,/i.test(value)) return value;
  try {
    const url = new URL(value, location.origin);
    return url.protocol === "https:" || url.origin === location.origin ||
      (url.protocol === "http:" && ["localhost","127.0.0.1"].includes(url.hostname) && ["localhost","127.0.0.1"].includes(location.hostname)) ? url.href : "";
  } catch { return ""; }
}
function portrait(profile, kind) {
  const box = el("div", undefined, "partner-" + kind);
  let src = mediaUrl(profile[kind + "Url"]);
  if(src){
    const url=new URL(src);
    const media=/^\/(?:minecraft\/)?v1\/partners\/media\/([a-f0-9]{64})$/.exec(url.pathname);
    if(media && (url.origin===location.origin || url.origin==="https://api.north.bloomclient.org"))src="/v1/partners/media/"+media[1];
  }
  if(!src && kind==="avatar" && (/^https:\/\/textures\.minecraft\.net\/texture\/[a-f0-9]{32,64}$/.test(profile.defaultSkinUrl) || (studioPreview && /^data:image\/png;base64,/.test(profile.defaultSkinUrl)))){
    box.classList.add("partner-skin-face");
    const image=new Image();image.alt="";image.src=profile.defaultSkinUrl;
    box.append(image,image.cloneNode());
    return box;
  }
  if (!src) {
    if (kind === "avatar") box.textContent = (profile.displayName || profile.handle).slice(0,1);
    return box;
  }
  const crop = profile[kind + "Crop"] || {};
  const image = new Image();
  image.alt = "";
  image.loading = "lazy";
  const coord = (v, min, max, fallback) => Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
  const point = coord(crop.x, 0, 100, 50) + "% " + coord(crop.y, 0, 100, 50) + "%";
  image.style.objectPosition = point;
  image.style.transformOrigin = point;
  image.style.transform = "scale(" + coord(crop.zoom, 1, 3, 1) + ")";
  image.src = src;
  box.append(image);
  return box;
}
function artwork(item) {
  const box = el("span", undefined, "partner-art cosmetic-preview-surface");
  const source = new Image();
  source.loading = "lazy";
  source.alt = "";
  const path = mediaUrl(item.textureUrl);
  if (path) {
    // The approved static cloak uses the same 10×16 back face as the launcher.
    const face = el("span", undefined, "partner-art-face");
    source.addEventListener("error", () => box.replaceChildren(el("small","Preview unavailable")));
    source.src = path;
    face.append(source);
    box.append(face);
  } else box.append(el("small", "Preview unavailable"));
  return box;
}
function sharePath(handle, id) {
  return "/@" + encodeURIComponent(handle) + (id ? "?item=" + encodeURIComponent(id) : "");
}
function replacePartnerLocation(path) {
  history.replaceState(null,"",path);
  window.dispatchEvent(new Event("delight:partner-location"));
}
async function read(path, signal) {
  const response = await fetch(path, {signal, credentials:"same-origin", cache:"no-store"});
  if (!response.ok) throw new Error(response.status === 404 ? "This partner page is unavailable." : "Couldn’t load partners. Try again.");
  return response.json();
}
function status(message) {
  const node = el("p",message,"partner-status");
  node.setAttribute("role","status");
  return node;
}
function primaryClick(event) {
  return event.button===0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
function partnerActions(profile, item) {
  const path=sharePath(profile.handle,item?.id);
  const section=el("div",undefined,"partner-action-group");
  const actions=el("div",undefined,"partner-actions");
  const open=link("Open in Delight","delight://partner/"+profile.handle+(item?"?item="+item.id:""),"partner-primary");
  const fallback=el("div",undefined,"partner-fallback");
  fallback.hidden=true;
  const download=link("Download the launcher","/downloads/");
  download.target="_blank"; download.rel="noopener";
  fallback.append(download);
  open.addEventListener("click",()=>{fallback.hidden=false;});
  const copied=status("");
  const copy=button("Copy link",async()=>{
    const url=new URL(path,location.origin).href;
    const manual=()=>{
      if (!copied.isConnected || copied.querySelector("input")) return;
      const input=el("input"); input.readOnly=true; input.value=url;
      input.setAttribute("aria-label","Share link"); copied.replaceChildren(input); input.select();
    };
    const fallbackTimer=setTimeout(manual,600);
    try { await navigator.clipboard.writeText(url); copied.textContent="Link copied."; }
    catch { manual(); }
    finally { clearTimeout(fallbackTimer); }
  });
  actions.append(open,copy); section.append(actions,fallback,copied);
  return section;
}
function identityHeader(profile) {
  const identity=el("header",undefined,"partner-identity");
  const words=el("div");
  words.append(el("h1",profile.displayName || profile.handle));
  if (profile.bio) words.append(el("p",profile.bio));
  const socials=el("div",undefined,"partner-socials");
  for (const entry of profile.socials || []) {
    const social=partnerSocialLink(entry.url,entry.label);
    if (!social) continue;
    const a=link("",social.href);
    a.target="_blank"; a.rel="noopener noreferrer";
    a.title=social.title; a.setAttribute("aria-label",social.title);
    const icon=el("img");
    icon.width=18; icon.height=18; icon.alt=""; icon.referrerPolicy="no-referrer";
    icon.addEventListener("error",()=>useFallbackSocialIcon(icon),{once:true});
    icon.src=social.icon;
    a.append(icon);
    socials.append(a);
  }
  if (socials.childElementCount) words.append(socials);
  identity.append(portrait(profile,"avatar"),words);
  return identity;
}
let displayedProfile;
function renderProfile(profile) {
  if (!studioPreview && !validHandle.test(profile.handle)) throw Error("This partner page is unavailable.");
  displayedProfile=profile;
  const name=profile.displayName || profile.handle;
  const requested=new URLSearchParams(location.search).get("item");
  const items=(profile.items || []).filter(item=>itemId.test(item.id));
  const selected=items.find(item=>item.id===requested);
  if (!studioPreview && location.pathname!=="/@"+profile.handle) replacePartnerLocation(sharePath(profile.handle,requested));
  document.title=(selected ? selected.name+" · "+name : name)+" · Delight Partners";
  root.style.setProperty("--partner-accent",/^#[\da-f]{6}$/i.test(profile.accent)?profile.accent:"#000000");
  for (const key of ["banner","align","shape","size","catalog"]) root.dataset[key]=profile.layout?.[key]??"";
  const canonical=document.querySelector('link[rel="canonical"]');
  if(canonical) canonical.href=new URL(sharePath(profile.handle),canonical.href).href;

  if (selected) {
    const back=link("← "+name+"’s catalog",sharePath(profile.handle),"partner-back");
    back.addEventListener("click",event=>{
      if (!primaryClick(event)) return;
      event.preventDefault();
      if (history.state?.partnerDetail) {history.back(); return;}
      replacePartnerLocation(sharePath(profile.handle));
      renderProfile(profile);
      root.querySelector('[data-cosmetic="'+selected.id+'"]')?.focus();
    });
    const detail=el("section",undefined,"partner-selection");
    detail.setAttribute("aria-label","Selected cosmetic");
    const info=el("div",undefined,"partner-details");
    const heading=el("h1",selected.name);
    heading.tabIndex=-1;
    info.append(el("small","Cloak"),heading,el("p","By "+name,"partner-byline"));
    if (selected.description) info.append(el("p",selected.description));
    info.append(partnerActions(profile,selected));
    detail.append(artwork(selected),info);
    root.replaceChildren(back,detail);
    return;
  }

  root.replaceChildren(link("← Partners","/partners/","partner-back"),portrait(profile,"cover"),identityHeader(profile));
  if (requested) root.append(status("This cosmetic is no longer listed."));
  const heading=el("div",undefined,"partner-catalog-heading");
  heading.append(el("h2","Catalog"),partnerActions(profile));
  root.append(heading);
  if (!items.length) {root.append(status("This partner has no published cosmetics."));return;}
  const grid=el("div",undefined,"partner-catalog");
  for (const item of items) {
    const tile=link("",sharePath(profile.handle,item.id),"partner-tile");
    tile.dataset.cosmetic=item.id;
    const body=el("span",undefined,"partner-tile-info");
    body.append(el("small","Cloak"),el("strong",item.name));
    tile.append(artwork(item),body);
    tile.addEventListener("click",event=>{
      if (!primaryClick(event)) return;
      event.preventDefault();
      history.replaceState({partnerGrid:{id:item.id,scrollY:window.scrollY}},"");
      history.pushState({partnerDetail:true},"",tile.href);
      window.dispatchEvent(new Event("delight:partner-location"));
      renderProfile(profile);
      window.scrollTo(0,0);
      root.querySelector("h1")?.focus({preventScroll:true});
    });
    grid.append(tile);
  }
  root.append(grid);
}
window.addEventListener("popstate",()=>{
  if (!displayedProfile) return;
  renderProfile(displayedProfile);
  window.dispatchEvent(new Event("delight:partner-location"));
  const previous=history.state?.partnerGrid;
  if (previous && itemId.test(previous.id)) requestAnimationFrame(()=>{
    root.querySelector('[data-cosmetic="'+previous.id+'"]')?.focus({preventScroll:true});
    window.scrollTo(0,previous.scrollY);
  });
});
async function directory(signal) {
  const heading=el("h1","Partners");
  const search=el("input"); search.type="search"; search.placeholder="Search partners"; search.setAttribute("aria-label","Search partners");
  const bar=el("div",undefined,"partner-bar"); const actions=el("div",undefined,"partner-bar-actions"); actions.append(search,link("Apply to partner","/partners/?apply=1","partner-primary")); bar.append(heading,actions);
  const grid=el("div",undefined,"partner-directory");
  root.replaceChildren(bar,grid);
  const more=button("More partners",()=>refresh(nextCursor));
  more.hidden=true; root.append(more);
  let nextCursor=null, generation=0, timer;
  async function refresh(cursor) {
    const request=++generation, needle=search.value.trim();
    const params=new URLSearchParams({q:needle});
    if(cursor)params.set("cursor",cursor); else {nextCursor=null;grid.replaceChildren(status("Loading partners…"));}
    more.disabled=true;
    let data;
    try {data=await read("/v1/partners?"+params,signal);}
    catch(error) {
      if(!signal.aborted && generation===request) {
        if(!cursor)grid.replaceChildren(status(error.message));
        more.hidden=false;more.disabled=false;more.textContent="Retry";
      }
      return;
    }
    if(signal.aborted || request!==generation)return;
    const matches=data.items.filter(p=>validHandle.test(p.handle));
    const cards=matches.map(p=>{
      const a=link("",sharePath(p.handle),"partner-entry");
      a.append(portrait(p,"cover"));
      const identity=el("div",undefined,"partner-entry-identity");
      identity.append(portrait(p,"avatar"),el("strong",p.displayName||p.handle));
      a.append(identity);
      const featured=p.items?.find(item=>item.id===p.featuredId) || p.featuredItem;
      if (featured) {const sample=el("div",undefined,"partner-featured-sample");sample.append(artwork(featured),el("span",featured.name));a.append(sample);}
      return a;
    });
    if(cursor)grid.append(...cards);else grid.replaceChildren(...cards);
    if (!grid.childElementCount) grid.append(status(needle?"No matching partners.":"No published partner pages yet."));
    nextCursor=data.nextCursor;more.hidden=!nextCursor;more.disabled=false;more.textContent="More partners";
  }
  search.maxLength=100;
  search.addEventListener("input",()=>{generation++;clearTimeout(timer);timer=setTimeout(()=>refresh(null),150);});
  refreshDirectory=()=>refresh(null);
  await refresh(null);
}
async function start() {
  load?.abort(); load=new AbortController(); const {signal}=load;
  refreshDirectory=undefined;
  try {
    if (location.pathname === "/partners/" && new URLSearchParams(location.search).has("apply")) { showApplication(root); return; }
    const match=/^\/@([^/]+)\/?$/.exec(location.pathname);
    if (!match) return await directory(signal);
    if (!validHandle.test(match[1])) throw Error("This partner address is invalid.");
    const profile=await read("/v1/partners/"+encodeURIComponent(match[1]),signal);
    if (!signal.aborted) {
      const revision=profile.contentRevision || JSON.stringify(profile);
      if (profileRevision===revision) return;
      renderProfile(profile);
      profileRevision=revision;
    }
  } catch (error) {
    if(!signal.aborted) {
      profileRevision=undefined; displayedProfile=undefined;
      root.replaceChildren(status(error.message),button("Retry",start),link("All partners","/partners/"));
    }
  }
}
if (studioPreview) {
  document.addEventListener("studio-profile-draft", event=>renderProfile(event.detail));
  root.addEventListener("click",event=>{
    const action=event.target.closest("a,button");
    if(!action)return;
    event.preventDefault(); event.stopImmediatePropagation();
    if(action.dataset.cosmetic)document.dispatchEvent(new CustomEvent("studio-profile-cosmetic",{detail:action.dataset.cosmetic}));
  },true);
} else {
  window.addEventListener("pageshow",start);
  window.addEventListener("pagehide",()=>load?.abort());
  document.addEventListener("visibilitychange",()=>{
    if (document.visibilityState==="visible" && !new URLSearchParams(location.search).has("apply")) (refreshDirectory || start)();
  });
}

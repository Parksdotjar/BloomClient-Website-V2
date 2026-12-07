// Run with a local Playwright install and CHROME_PATH to regenerate the committed JPEGs.
import { copyFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'vite';
import * as icons from 'lucide';
import { pages, cardPath } from './site-metadata.mjs';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},server:{watch:null,port:0,host:'127.0.0.1'}});
await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
const sections = { downloads:'Download',changelog:'History',tickets:'Tickets',support:'LifeBuoy',team:'Users',community:'MessagesSquare',privacypolicy:'ShieldCheck',tos:'ScrollText',signin:'LogIn',verify:'BadgeCheck',home:'Clapperboard',studio:'Clapperboard',dashboard:'PanelsTopLeft',partners:'UsersRound',partner:'Paintbrush',owner:'Settings', 'admin-connect':'Monitor', 'link-player':'Link', connect:'Cable',connected:'CircleCheck',admin:'Settings',demo:'MonitorPlay', 'shared-modpack':'Package' };
const photos={'/':'/client-home.png','/projects/delight-launcher/':'/client-home.png','/projects/delight-studio/':'/studio/layer-workspace.png','/projects/delight-studio/motion/':'/studio/ease.png','/projects/delight-studio/color/':'/studio/color-workspace.png','/projects/delight-studio/workflow/':'/studio/layer-workspace.png','/demo/':'/client-home.png'};
try {
  const page=await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:1});
  const template=await readFile(new URL('./social-card.html',import.meta.url),'utf8');
  await page.goto(new URL('/scripts/social-card.html',server.resolvedUrls.local[0]).href);
  await mkdir('public/social/cards',{recursive:true});
  for (const [route,[title]] of Object.entries({...pages,'/shared-modpack/':['Shared modpack — Delight Launcher']})){
    await page.setContent(template);
    const section=route.split('/').filter(Boolean).at(-1);
    const glyph=icons[sections[section]] || icons.Layers;
    await page.evaluate(async ({route,title,photo,glyph})=>{
      const main=document.querySelector('main');
      const [name,product]=title.split(/ [—·] /);
      document.querySelector('h1').textContent=name;
      document.querySelector('header span').textContent=product==='Delight' || !product ? 'Delight Productions' : product;
      if(photo){
        const image=new Image();image.className='media';image.src=photo;main.prepend(image);
        main.classList.add('photo');document.querySelector('.icon').remove();
        if(route==='/'){
          main.classList.add('directory');
          const studio=new Image();studio.src='/studio/layer-workspace.png';studio.className='media second';main.prepend(studio);
          document.querySelector('header span').textContent='';
        }
      }else{
        const ns='http://www.w3.org/2000/svg';const svg=document.createElementNS(ns,'svg');
        for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.65','stroke-linecap':'round','stroke-linejoin':'round'}))svg.setAttribute(k,v);
        for(const [tag,attrs] of glyph){const node=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);svg.append(node);}
        document.querySelector('.icon').append(svg);
      }
      await Promise.all([...document.images].map(image=>image.decode()));
      await document.fonts.ready;
    },{route,title,photo:photos[route],glyph});
    await page.screenshot({path:path.join('public',cardPath(route)),type:'jpeg',quality:89});
  }
  await copyFile('public'+cardPath('/projects/delight-launcher/'),'public/social/delight-launcher.jpg');
}finally{await browser.close();await server.close();}

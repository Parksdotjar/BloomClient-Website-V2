import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {build,loadConfigFromFile} from "vite";

// Package the public site's renderer and styles for an offline, draft-only Studio frame.
export async function buildStudioProfile(output) {
  const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
  const {config:websiteConfig}=await loadConfigFromFile({command:"build",mode:"production"},path.join(root,"vite.config.js"),root);
  const entry="virtual:studio-profile";
  const result=await build({root,configFile:false,mode:"studio-profile",base:"./",publicDir:false,
    css:websiteConfig.css,plugins:[{name:"studio-profile-entry",
      resolveId(id){if(id===entry)return "\0"+entry;},
      load(id){if(id==="\0"+entry)return 'import "/src/style.css";import "/src/delight-design.css";import "/src/partners.css";import "/src/partners.js";';},
    }],
    build:{write:false,assetsInlineLimit:0,cssCodeSplit:false,rollupOptions:{input:entry,
      output:{format:"iife",assetFileNames:"[name]-[hash][extname]"}}}
  });
  const bundle=result.output;
  const script=bundle.find(file=>file.type==="chunk" && file.isEntry).code;
  const css=bundle.find(file=>file.type==="asset" && file.fileName.endsWith(".css")).source;
  for(const file of bundle) {
    if(file.type==="asset" && !file.fileName.endsWith(".css"))await fs.writeFile(path.join(output,file.fileName),file.source);
  }
  // Content determines the frame height. A viewport-height minimum would feed back into ResizeObserver.
  const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Website preview</title><style>${css}
  html,body{min-height:0}body.partner-site{padding-bottom:0}.partner-page{min-height:0}</style>
  <body class="partner-site"><main class="partner-page"></main><script>${script.replace(/<\/script/gi,"<\\/script")}</script></body></html>`;
  await fs.writeFile(path.join(output,"website-preview.html"),html);
}

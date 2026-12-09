import fs from 'node:fs';
const path=process.argv[2];if(!path)throw Error('Pass the production server.mjs path');
let source=fs.readFileSync(path,'utf8');
function replaceOnce(before,after){if(source.split(before).length!==2)throw Error('Expected exactly one integration anchor: '+before);source=source.replace(before,after);}
replaceOnce('import { createSupportApi } from "./support/tickets.mjs";', 'import { createSupportApi } from "./support/tickets.mjs";\nimport { createPartnerApplications } from "./support/partner-applications.mjs";');
replaceOnce('const support = createSupportApi(accountRuntime);','const support = createSupportApi(accountRuntime);\nconst partnerApplications = createPartnerApplications(accountRuntime);');
replaceOnce('    if (await capeAdmin.handle(request, response, pathname)) return;', '    if (await partnerApplications.handle(request, response, pathname)) return;\n    if (await capeAdmin.handle(request, response, pathname)) return;');
fs.writeFileSync(path,source);

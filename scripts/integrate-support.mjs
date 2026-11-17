import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Restore support in an existing backend; never replace its other services.
const root = process.argv[2] && path.resolve(process.argv[2]);
if (!root) throw new Error("Pass the existing backend directory");
const serverPath = path.join(root, "server.mjs");
const dockerPath = path.join(root, "Dockerfile");
const source = fileURLToPath(new URL("../server/support/tickets.mjs", import.meta.url));
const originalServer = fs.readFileSync(serverPath, "utf8");
const originalDocker = fs.readFileSync(dockerPath, "utf8");
const supportSource = fs.readFileSync(source);
const accountRuntime = "const accountRuntime = await authFromEnvironment();";
const accountInitializer = "const accounts = createAccountApi(accountRuntime);";
const accountHandler = "if (await accounts.handle(request, response, pathname))";
const supportImport = 'import { createSupportApi } from "./support/tickets.mjs";';
const supportInitializer = "const support = createSupportApi(accountRuntime);";
const supportHandler = 'if ((pathname.startsWith("/v1/tickets") || pathname.startsWith("/v1/owner/tickets") || pathname === "/v1/account/capabilities") && await support.handle(request, response, pathname, url)) return;';
const supportCopy = "COPY --chown=node:node support /app/support";
const occurrences = (text, value) => text.split(value).length - 1;

// Validate every input before changing the server, Dockerfile, or support module.
// An unfamiliar or partially applied layout needs review, not a guessed repair.
if ([accountRuntime, accountInitializer, accountHandler].some((anchor) => occurrences(originalServer, anchor) !== 1)) {
  throw new Error("Unknown backend layout; inspect before integrating support");
}
const hasSupport = /createSupportApi|support\/tickets\.mjs|support\.handle/.test(originalServer);
if (hasSupport && ([supportImport, supportInitializer, supportHandler].some((anchor) => occurrences(originalServer, anchor) !== 1) ||
    occurrences(originalServer, "createSupportApi") !== 2 || occurrences(originalServer, "support.handle") !== 1 ||
    originalServer.indexOf(supportImport) > originalServer.indexOf(supportInitializer) ||
    originalServer.indexOf(supportInitializer) < originalServer.indexOf(accountInitializer) ||
    originalServer.indexOf(supportInitializer) > originalServer.indexOf(supportHandler) ||
    originalServer.indexOf(supportHandler) > originalServer.indexOf(accountHandler))) {
  throw new Error("Partial or unfamiliar support integration; inspect before changing backend files");
}
const hasSupportCopy = originalDocker.includes("/app/support");
if (hasSupportCopy && (occurrences(originalDocker, supportCopy) !== 1 || occurrences(originalDocker, "/app/support") !== 1)) {
  throw new Error("Unfamiliar support Docker copy; inspect before changing backend files");
}
if (!hasSupportCopy && occurrences(originalDocker, "USER node") !== 1) {
  throw new Error("Unknown Dockerfile; add the support copy explicitly");
}

const server = hasSupport ? originalServer : (supportImport + "\n" + originalServer)
  .replace(accountInitializer, accountInitializer + "\n" + supportInitializer)
  .replace(accountHandler, supportHandler + "\n    " + accountHandler);
const docker = hasSupportCopy ? originalDocker : originalDocker.replace("USER node", supportCopy + "\nUSER node");
fs.mkdirSync(path.join(root, "support"), { recursive: true });
fs.writeFileSync(path.join(root, "support/tickets.mjs"), supportSource);
if (server !== originalServer) fs.writeFileSync(serverPath, server);
if (docker !== originalDocker) fs.writeFileSync(dockerPath, docker);
console.log("Support routes integrated; existing backend services preserved.");

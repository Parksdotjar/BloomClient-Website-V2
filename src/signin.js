import { authClient, getAccount, getAuthConfig } from "./auth-client.js";
import { notify } from "./notification-bar.js";

const providerNames = { microsoft: "Microsoft", google: "Google", github: "GitHub" };
const buttons = [...document.querySelectorAll("[data-provider]")];
const params = new URLSearchParams(location.search);
const requestedReturn = params.get("returnTo") || params.get("return");
function localReturnPath(value) {
  if (value?.startsWith("/") && !value.startsWith("//")) {
    try {
      const url = new URL(value, location.origin);
      if (url.origin === location.origin && !url.pathname.startsWith("//")) return url.pathname + url.search + url.hash;
    } catch { /* Use the dashboard for invalid destinations. */ }
  }
  return "/dashboard/";
}
const callbackURL = localReturnPath(requestedReturn);

const messages = {
  account_not_linked: "That provider uses the same email as another Delight account. Sign in with the original provider, then connect this one from the dashboard.",
  account_already_linked_to_different_user: "That provider is already connected to another Delight account.",
  access_denied: "Sign-in was cancelled.",
};

async function initialize() {
  const existing = await getAccount().catch(() => null);
  if (existing && !params.has("switch")) {
    location.replace(callbackURL);
    return;
  }

  const error = params.get("error");
  if (error) notify(messages[error] || "Delight could not complete that sign-in. Please try again.", "error");

  try {
    const { providers } = await getAuthConfig();
    for (const button of buttons) {
      const available = providers.includes(button.dataset.provider);
      button.disabled = !available;
      if (!available) button.title = `${providerNames[button.dataset.provider]} sign-in is not configured on this server yet.`;
    }
    if (!providers.length) notify("Sign-in is currently unavailable.", "error");
  } catch {
    for (const button of buttons) button.disabled = true;
    notify("The Delight account service is unavailable.", "error");
  }
}

for (const button of buttons) {
  button.addEventListener("click", async () => {
    const available = buttons.filter(item => !item.disabled);
    for (const item of available) item.disabled = true;
    notify(`Opening ${providerNames[button.dataset.provider]}…`, "info");
    try {
      const result = await authClient.signIn.social({ provider: button.dataset.provider, callbackURL, errorCallbackURL: requestedReturn ? "/signin/?returnTo=" + encodeURIComponent(callbackURL) : "/signin/" });
      if (result?.error) throw new Error(result.error.message || "Sign-in could not be started.");
    } catch (error) {
      for (const item of available) item.disabled = false;
      notify(error.message || "Sign-in could not be started.", "error");
    }
  });
}

initialize();

import { getAccount } from "./auth-client.js";

const status = document.querySelector("[data-status]");
const approve = document.querySelector("[data-approve]");
const id = new URLSearchParams(location.search).get("id");

function signIn() {
  location.replace(
    "/signin/?returnTo=" + encodeURIComponent(location.pathname + location.search),
  );
}

async function init() {
  if (!id) {
    status.textContent = "Open sign-in from Delight Admin.";
    return;
  }
  try {
    const account = await getAccount();
    if (!account) return signIn();
    const check = await fetch("/v1/owner/content/session");
    if (check.status === 401) return signIn();
    if (check.status === 403) {
      status.textContent = "This Delight account does not have publishing access.";
      return;
    }
    if (!check.ok) throw new Error();
    status.textContent = "Connect Delight Admin as " +
      (account.user.name || "the Delight owner") + "? This allows managing drafts, images, published changelogs, and client notices.";
    approve.hidden = false;
  } catch {
    status.textContent = "Could not check your account. Reload to try again.";
  }
}

approve.addEventListener("click", async () => {
  approve.disabled = true;
  try {
    const res = await fetch("/v1/content/native/approve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // Send the site origin for the approval check without exposing the grant URL.
      referrerPolicy: "origin",
      body: JSON.stringify({ id }),
    });
    if (res.status === 401) return signIn();
    if (res.status === 400) {
      status.textContent = "Connection expired. Start sign-in again from Delight Admin.";
      approve.hidden = true;
      return;
    }
    if (res.status === 403) {
      status.textContent = "This connection was not authorized. Check your Delight account and try again.";
      approve.disabled = false;
      return;
    }
    if (!res.ok) throw new Error();
    status.textContent = "Connected. You can return to Delight Admin.";
    approve.hidden = true;
  } catch {
    status.textContent = "Could not connect right now. Try again.";
    approve.disabled = false;
  }
});
void init();

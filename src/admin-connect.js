import { getAccount } from "./auth-client.js";
const status = document.querySelector("[data-status]"),
  approve = document.querySelector("[data-approve]"),
  id = new URLSearchParams(location.search).get("id");
async function init() {
  if (!id) {
    status.textContent = "Open sign-in from Delight Admin.";
    return;
  }
  const account = await getAccount().catch(() => null);
  if (!account) {
    location.replace(
      "/signin/?returnTo=" +
        encodeURIComponent(location.pathname + location.search),
    );
    return;
  }
  const check = await fetch("/v1/owner/content/session");
  if (!check.ok) {
    status.textContent = "This Delight account does not have publishing access.";
    return;
  }
  status.textContent = `Connect Delight Admin as ${account.user.name || "the Delight owner"}? This allows managing drafts, images, and published changelogs.`;
  approve.hidden = false;
}
approve.addEventListener("click", async () => {
  approve.disabled = true;
  try {
    const res = await fetch("/v1/content/native/approve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (!res.ok) throw Error();
    status.textContent = "Connected. You can return to Delight Admin.";
    approve.hidden = true;
  } catch {
    status.textContent =
      "Connection expired. Start sign-in again from Delight Admin.";
  }
});
init();

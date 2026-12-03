const form = document.querySelector("#link-player-form");
const input = document.querySelector("#player-code");
const track = document.querySelector(".slot-track");
const submit = document.querySelector('button[form="link-player-form"]');
const status = document.querySelector("#feedback");
function showSignIn() {
  form.hidden = submit.hidden = true;
  document.querySelector("[data-player-signin]").hidden = false;
  document.querySelector(".connect-intro").textContent = "Sign in to Delight to enter your launcher code.";
  status.textContent = "";
}
let busy = false;
const slots = Array.from({length: 8}, () => track.appendChild(document.createElement("span")));
function render() {
  const value = input.value.replace(/[^0-9]/g, "").slice(0, 8);
  if (input.value !== value) input.value = value;
  for (const [index, slot] of slots.entries()) {
    const digit = value[index] || "";
    if (slot.textContent !== digit) {
      const glyph = document.createElement("b");
      glyph.textContent = digit;
      slot.replaceChildren(glyph);
    }
    slot.classList.toggle("active", index === Math.min(input.selectionStart ?? value.length, 7));
  }
  submit.disabled = busy || value.length !== 8;
}
for (const event of ["input","select","keyup","click","focus"]) input.addEventListener(event, render);
input.addEventListener("input", () => {status.textContent = "";});
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (busy || input.value.length !== 8) return;
  busy = true; input.readOnly = true; render();
  try {
    const res = await fetch("/v1/social/player-links", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({code:input.value})});
    if (res.status === 401) {
      showSignIn();
    } else if (res.ok) {
      form.hidden = submit.hidden = true; input.value = "";
      const launcher = document.querySelector("[data-return-launcher]");
      launcher.hidden = false;
      const dashboard = document.querySelector(".player-connections-link");
      dashboard.href = "/dashboard/";
      dashboard.textContent = "Back to dashboard";
      document.querySelector("#connect-title").textContent = "Player linked";
      launcher.focus();
      document.querySelector(".connect-intro").textContent = "Your Minecraft player is connected to your Delight account.";
      status.textContent = "";
    } else {
      status.textContent = res.status === 429 ? "Too many attempts. Try again in five minutes." : res.status === 409 ? "This player is already linked." : res.status === 400 ? "That code is invalid or expired. Get a new code in the launcher." : "Linking is unavailable. Try again.";
    }
  } catch { status.textContent = "Couldn’t reach Delight. Try again."; }
  finally {busy = false; input.readOnly = false; render();}
});
render();
fetch("/v1/social/player-links", {cache:"no-store"}).then(res => {
  if (res.status === 401) showSignIn();
}).catch(() => {});

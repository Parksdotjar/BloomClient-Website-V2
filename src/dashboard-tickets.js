import { createTicket, formatTicketDate, getTicket, listTickets, replyToTicket, ticketStatus } from "./tickets-api.js";
import { bindTicketDraft } from "./ticket-drafts.js";
import { ticketFromHash, ticketHash } from "./ticket-navigation.js";
import { retryState } from "./retry-state.js";

const categoryNames = { technical: "Technical issue", launcher: "Launcher or update", cosmetics: "Locker or cosmetics", account: "Account", other: "Other" };

export function initializeDashboardTickets({ notify, userId }) {
  const home = document.querySelector("[data-ticket-home]");
  const list = document.querySelector("[data-ticket-list]");
  const compose = document.querySelector("[data-ticket-compose]");
  const thread = document.querySelector("[data-ticket-thread]");
  const createForm = document.querySelector("[data-ticket-create-form]");
  const replyForm = document.querySelector("[data-ticket-reply-form]");
  let openTicketId = null;
  let pollTimer = null;
  let requestNumber = 0;
  let replyDraft;
  let messageSignature = '';
  const createDraft = bindTicketDraft(createForm, { userId, scope: 'dashboard-create', fields: ['category', 'subject', 'message'] });

  const show = (panel) => {
    home.hidden = panel !== home;
    compose.hidden = panel !== compose;
    thread.hidden = panel !== thread;
  };

  const makeStatus = (status) => {
    const item = document.createElement("span");
    item.className = "ticket-status";
    item.dataset.status = status;
    item.textContent = ticketStatus[status] || status;
    return item;
  };

  const renderList = async () => {
    try {
      const result = await listTickets();
      list.replaceChildren();
      if (!result.tickets.length) {
        const empty = document.createElement("div");
        empty.className = "ticket-empty-state";
        const mark = document.createElement("span");
        mark.textContent = "✦";
        const title = document.createElement("strong");
        title.textContent = "No ticket history";
        const copy = document.createElement("p");
        copy.textContent = "When you need help, start a private conversation with Delight support.";
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = "Create your first ticket";
        button.addEventListener("click", () => show(compose));
        empty.append(mark, title, copy, button);
        list.append(empty);
        return;
      }
      for (const ticket of result.tickets) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "ticket-row";
        const copy = document.createElement("span");
        const title = document.createElement("strong");
        title.textContent = ticket.subject;
        const meta = document.createElement("small");
        meta.textContent = `${categoryNames[ticket.category] || "Support"} · Updated ${formatTicketDate(ticket.updatedAt)}`;
        copy.append(title, meta);
        const arrow = document.createElement("span");
        arrow.className = "ticket-row-arrow";
        arrow.textContent = "›";
        button.append(copy, makeStatus(ticket.status), arrow);
        button.addEventListener("click", () => openThread(ticket.id));
        list.append(button);
      }
    } catch {
      retryState(list, 'Your tickets could not be loaded.', renderList);
    }
  };

  const renderThread = (result) => {
    document.querySelector("[data-ticket-subject]").textContent = result.ticket.subject;
    document.querySelector("[data-ticket-category]").textContent = categoryNames[result.ticket.category] || "Support";
    const status = document.querySelector("[data-ticket-status]");
    status.dataset.status = result.ticket.status;
    status.textContent = ticketStatus[result.ticket.status] || result.ticket.status;
    const messages = document.querySelector("[data-ticket-messages]");
    const signature = JSON.stringify(result.messages);
    if (signature === messageSignature) return;
    const nearBottom = messages.scrollHeight - messages.scrollTop - messages.clientHeight < 60;
    const previousTop = messages.scrollTop;
    const first = !messageSignature;
    messageSignature = signature;
    messages.replaceChildren();
    for (const message of result.messages) {
      const article = document.createElement("article");
      article.className = "ticket-message";
      article.dataset.author = message.authorRole;
      const label = document.createElement("div");
      const author = document.createElement("strong");
      author.textContent = message.authorRole === "owner" ? "Delight Support" : "You";
      const time = document.createElement("time");
      time.dateTime = new Date(message.createdAt).toISOString();
      time.textContent = formatTicketDate(message.createdAt);
      const body = document.createElement("p");
      body.textContent = message.body;
      label.append(author, time);
      article.append(label, body);
      messages.append(article);
    }
    messages.scrollTop = first || nearBottom ? messages.scrollHeight : previousTop;
  };

  const refreshThread = async ({ quiet = false } = {}) => {
    if (!openTicketId) return;
    const id = openTicketId, request = ++requestNumber;
    try {
      const result = await getTicket(id);
      if (id === openTicketId && request === requestNumber) {
        renderThread(result); replyForm.hidden = false;
      }
    } catch (error) {
      if (id !== openTicketId || request !== requestNumber) return;
      if (!quiet || !messageSignature) {
        replyForm.hidden = true;
        retryState(document.querySelector('[data-ticket-messages]'), error.status === 404 || error.status === 403 ? 'This ticket is unavailable for this account.' : 'This conversation could not be loaded.', () => refreshThread());
      }
    }
  };

  const openThread = async (id) => {
    openTicketId = id;
    if (location.hash !== ticketHash(id)) history.pushState(null, '', ticketHash(id));
    replyDraft?.dispose();
    replyForm.reset();
    replyDraft = bindTicketDraft(replyForm, { userId, scope: `reply:${id}`, fields: ['message'] });
    messageSignature = '';
    replyForm.hidden = true;
    show(thread);
    document.querySelector("[data-ticket-messages]").innerHTML = '<p class="ticket-empty">Loading conversation…</p>';
    await refreshThread();
    if (openTicketId !== id) return;
    clearInterval(pollTimer);
    pollTimer = setInterval(() => {
      if (location.hash.startsWith("#tickets") && !thread.hidden && !document.hidden) refreshThread({ quiet: true });
    }, 10_000);
  };

  document.querySelector("[data-new-ticket]").addEventListener("click", () => show(compose));
  document.querySelector("[data-close-compose]").addEventListener("click", () => show(home));
  document.querySelector("[data-ticket-back]").addEventListener("click", async () => { history.pushState(null, '', '#tickets'); openTicketId = null; replyDraft?.dispose(); clearInterval(pollTimer); show(home); await renderList(); });

  createForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = createForm.querySelector("button[type=submit]");
    const data = new FormData(createForm);
    const submitted = createDraft.snapshot();
    button.disabled = true;
    notify("Sending your ticket…", "info");
    try {
      const result = await createTicket({ category: data.get("category"), subject: data.get("subject"), message: data.get("message") });
      if (createDraft.clear(submitted)) createForm.reset();
      notify("Ticket sent to Delight Support.", "success");
      await openThread(result.ticket.id);
    } catch (error) {
      notify(error.status === 429 ? "You have opened several tickets recently. Please wait before creating another." : "Your ticket could not be sent.", "error");
    } finally { button.disabled = false; }
  });

  replyForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = replyForm.elements.message;
    const message = input.value.trim();
    if (!message || !openTicketId) return;
    const id = openTicketId, submittedDraft = replyDraft, submitted = replyDraft.snapshot();
    const button = replyForm.querySelector("button");
    button.disabled = true;
    try {
      await replyToTicket(id, message);
      const cleared = submittedDraft.clear(submitted);
      if (id === openTicketId && cleared) input.value = "";
      notify("Reply sent.", "success");
      if (id === openTicketId) await refreshThread();
    } catch { notify("Your reply could not be sent.", "error"); }
    finally { button.disabled = false; }
  });

  function route() {
    const id = ticketFromHash(location.hash);
    if (id) { if (id !== openTicketId) void openThread(id); }
    else if (location.hash === '#tickets') {
      openTicketId = null; ++requestNumber; replyDraft?.dispose(); clearInterval(pollTimer); show(home); void renderList();
    } else { openTicketId = null; ++requestNumber; replyDraft?.dispose(); clearInterval(pollTimer); }
  }
  document.addEventListener('bloom:dashboard-view', route);
  window.addEventListener('popstate', route);
  renderList();
  return { refresh: renderList };
}

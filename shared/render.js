import { marked } from "marked";
import DOMPurify from "dompurify";
export const renderMarkdown = (md) =>
  DOMPurify.sanitize(marked.parse(md, { gfm: true }), {
    USE_PROFILES: { html: true },
    FORBID_TAGS: [
      "style",
      "form",
      "input",
      "button",
      "video",
      "audio",
      "iframe",
    ],
    FORBID_ATTR: ["style", "id", "name"],
  });
export function sections(md) {
  const out = [];
  let c = { title: "Notes", type: "other", markdown: "" },
    fence = false;
  for (const line of md.split("\n")) {
    if (/^\s*```|^\s*~~~/.test(line)) fence = !fence;
    const h = !fence && line.match(/^#{1,3}\s+(.+)$/);
    if (h) {
      if (c.markdown.trim()) out.push(c);
      const title = h[1].replace(/\*\*/g, "").trim();
      c = {
        title,
        type: /^(new|added|features)/i.test(title)
          ? "new"
          : /^(fix|bug)/i.test(title)
            ? "fixed"
            : /^(improve|performance|interface|changed)/i.test(title)
              ? "improved"
              : "other",
        markdown: "",
      };
    } else c.markdown += line + "\n";
  }
  if (c.markdown.trim()) out.push(c);
  return out;
}
const escape = (s) =>
  String(s || "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export function releaseHtml(e, latest = false) {
  const date = new Date(e.date + "T12:00:00Z").toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
  const url =
    /^https:\/\/github\.com\/Parksdotjar\/BloomClient-V2\/releases(?:\/|$)/.test(
      e.releaseUrl || "",
    )
      ? e.releaseUrl
      : "";
  return `<header class="release-heading"><span class="timeline-marker ${latest ? "current" : ""}"></span><div class="release-title-line"><h2>${escape(e.title)}</h2>${latest ? '<span class="latest-label">Latest</span>' : ""}<time datetime="${escape(e.date)}">${escape(date)}</time></div>${url ? `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">View release ↗</a>` : ""}</header><div class="release-card">${sections(
    e.markdown,
  )
    .map(
      (s) =>
        `<section class="change-group" data-change-type="${s.type}"><svg class="change-symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="${s.type === "new" ? "M12 5v14M5 12h14" : s.type === "fixed" ? "m5 12 4 4L19 6" : "M12 19V5m-6 6 6-6 6 6"}"/></svg><h3>${escape(s.title)}</h3><div class="markdown-body">${renderMarkdown(s.markdown)}</div></section>`,
    )
    .join("")}</div>`;
}

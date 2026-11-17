import fs from "node:fs";
import { JSDOM } from "jsdom";
const doc = new JSDOM(
  fs.readFileSync(process.argv[2] || "changelog/index.html", "utf8"),
).window.document;
const entries = [...doc.querySelectorAll("[data-release]")].map((el) => {
  const title = el.querySelector("h2").textContent.trim(),
    version = title.replace(/^Version\s+/i, "");
  const markdown = [...el.querySelectorAll("[data-change-type]")]
    .map(
      (g) =>
        `## ${g.querySelector("h3").textContent.trim()}\n\n` +
        [...g.querySelectorAll("li")]
          .map((li) => "- " + li.textContent.trim())
          .join("\n"),
    )
    .join("\n\n");
  return {
    id: "release-" + version.replace(/[^a-zA-Z0-9-]/g, "-"),
    title,
    version,
    date: el.querySelector("time").getAttribute("datetime"),
    releaseUrl: el.querySelector(".release-heading a")?.href || "",
    markdown,
  };
});
if (!entries.length || entries.some((e) => !e.markdown))
  throw Error("Incomplete import");
fs.writeFileSync(
  "server/content/seed.json",
  JSON.stringify(entries, null, 2) + "\n",
);
console.log(`Preserved ${entries.length} releases`);

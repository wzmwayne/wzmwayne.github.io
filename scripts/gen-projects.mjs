import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const user = process.argv[2] || "wzmwayne";
const raw = execFileSync("gh", ["api", `users/${user}/repos?per_page=100&sort=updated`, "--paginate"], { encoding: "utf8" });
const repos = raw.trim().split("\n").map((l) => JSON.parse(l)).flat();
const rows = repos.map((r) => ({
  name: r.name,
  description: r.description || "",
  homepage: r.name === "noll-ui" ? "https://wzml.us.ci/noll-ui/" : (r.homepage || ""),
  language: r.language || "",
  topics: r.topics || [],
  stars: r.stargazers_count || 0,
  size: r.size || 0,
  archived: r.archived,
  fork: r.fork,
  pushed: (r.pushed_at || "").slice(0, 10),
  url: r.html_url,
}));
// 备份类仓库不外露：名字或描述带 backup/备份/快照 的一律跳过
const hidden = (r) => /backup/i.test(r.name) || /备份|快照/.test(r.description || "");
const byStarAndSize = (a, b) => b.stars - a.stars || b.size - a.size || (b.pushed || "").localeCompare(a.pushed || "");
const active = rows.filter((r) => !r.archived && r.name !== `${user}.github.io` && !hidden(r)).sort(byStarAndSize);
const archived = rows.filter((r) => r.archived && !r.fork && !hidden(r)).sort(byStarAndSize);
const out = "// 项目列表：由 GitHub API 生成（scripts/gen-projects.mjs），请勿手改。\n" +
  "var nollRepos = " + JSON.stringify(active, null, 2) + ";\n" +
  "var nollArchived = " + JSON.stringify(archived, null, 2) + ";\n";
writeFileSync(join(root, "data", "projects.js"), out);
console.log(`projects: ${active.length} active, ${archived.length} archived`);
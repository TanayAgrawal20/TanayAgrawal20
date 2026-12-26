import { readFile, writeFile } from "node:fs/promises";

const USER = "TanayAgrawal20";

const query = encodeURIComponent(`author:${USER} type:pr is:merged`);
const url = `https://api.github.com/search/issues?q=${query}&per_page=100&sort=updated&order=desc`;

const res = await fetch(url, {
  headers: {
    Accept: "application/vnd.【entity-github¦canonical_name=GitHub】+json",
    Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
  },
});

if (!res.ok) {
  throw new Error(`GitHub API failed: ${res.status}`);
}

const { items } = await res.json();

// Apne khud ke repo ke PR hata do, sirf dusro ke project rakho
const prs = items.filter((pr) => {
  const repo = pr.repository_url.replace("https://api.github.com/repos/", "");
  return !repo.startsWith(`${USER}/`);
});

const projects = new Set(
  prs.map((pr) => pr.repository_url.replace("https://api.github.com/repos/", ""))
);

const rows = prs.map((pr) => {
  const repo = pr.repository_url.replace("https://api.github.com/repos/", "");
  const name = repo.split("/")[1];
  const title = pr.title.replaceAll("|", "\\|");
  return `| [${name}](https://github.com/${repo}) | [${title}](${pr.html_url}) | ✅ Merged |`;
});

const section = [
  `**${prs.length} merged PRs** across ${projects.size} projects:`,
  "",
  "| Project | Contribution | Status |",
  "|---|---|---|",
  ...rows,
].join("\n");

const readme = await readFile("README.md", "utf8");
const updated = readme.replace(
  /<!-- OSS:START -->[\s\S]*?<!-- OSS:END -->/,
  `<!-- OSS:START -->\n${section}\n<!-- OSS:END -->`
);

if (updated === readme) {
  console.log("No change");
} else {
  await writeFile("README.md", updated);
  console.log(`Updated with ${prs.length} merged PRs`);
}

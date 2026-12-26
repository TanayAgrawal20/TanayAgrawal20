import { readFile, writeFile } from "node:fs/promises";

const USER = "TanayAgrawal20";

const query = encodeURIComponent(`author:${USER} type:pr is:merged`);
const url = `https://api.github.com/search/issues?q=${query}&per_page=100&sort=updated&order=desc`;

const res = await fetch(url, {
  headers: {
    Accept: "application/vnd.github+json",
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
  const [owner, name] = repo.split("/");
  const title = pr.title.replaceAll("|", "\\|");
  const avatar = `<img src="https://github.com/${owner}.png?size=40" width="20" height="20" />`;
  const stars = `![stars](https://img.shields.io/github/stars/${repo}?style=flat-square&color=7C3AED)`;
  const merged = `![Merged](https://img.shields.io/badge/Merged-8957E5?style=flat-square)`;
  return `| ${avatar} **[${name}](https://github.com/${repo})** ${stars} | [${title}](${pr.html_url}) \`#${pr.number}\` | ${merged} |`;
});

const badge = (label, value) =>
  `![${label}](https://img.shields.io/badge/${label}-${value}-7C3AED?style=for-the-badge)`;

const section = [
  `<div align="center">`,
  "",
  `${badge("Merged_PRs", prs.length)} ${badge("Projects", projects.size)}`,
  "",
  `</div>`,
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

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
  const title = pr.title.replaceAll("|", "\\|");
  const date = new Date(pr.closed_at).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
  const status =
    "[Merged](https://img.shields.io/badge/Merged-8957E5?style=flat)";
  return `| [#${pr.number}](${pr.html_url}) | **${repo}** | ${title} | ${status} | ${date} |`;
});

const section = [
  "| PR | Repository | Description | Status | Date |",
  "|---|---|---|---|---|",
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

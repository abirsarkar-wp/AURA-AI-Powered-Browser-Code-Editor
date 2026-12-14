// Runs in the browser: GitHub's API and raw.githubusercontent.com allow CORS, so the Worker never
// downloads repo files (Workers Free has a 10 ms CPU budget per request).
import type { TemplateFolder } from "@/modules/playground/lib/path-to-json";

export type Template = "REACT" | "NEXTJS" | "EXPRESS" | "VUE" | "HONO" | "ANGULAR";

const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next", "out", "coverage", ".vscode", ".idea"]);
const SKIP_FILES = new Set(["package-lock.json", "yarn.lock", "pnpm-lock.yaml", "bun.lockb", ".DS_Store"]);
const BINARY = /\.(png|jpe?g|gif|webp|avif|ico|bmp|woff2?|ttf|otf|eot|mp3|mp4|webm|wav|ogg|pdf|zip|gz|tgz|tar|7z|jar|exe|dll|so|dylib|wasm|bin)$/i;
// shortcut: caps keep the saved project small (server actions accept 4 MB); raise with bodySizeLimit if needed.
const MAX_FILES = 300;
const MAX_FILE_BYTES = 200_000;
const MAX_TOTAL_BYTES = 3_000_000;

export function parseRepo(input: string): { owner: string; repo: string } | null {
  const m = input.trim().match(/^(?:https?:\/\/)?(?:www\.)?(?:github\.com\/)?([A-Za-z0-9-]+)\/([\w.-]+?)(?:\.git)?(?:\/.*)?$/);
  return m ? { owner: m[1], repo: m[2] } : null;
}

export function detectTemplate(packageJson?: string): Template {
  let deps: Record<string, string> = {};
  try {
    const pkg = JSON.parse(packageJson ?? "{}");
    deps = { ...pkg.dependencies, ...pkg.devDependencies };
  } catch {}
  if (deps.next) return "NEXTJS";
  if (deps["@angular/core"]) return "ANGULAR";
  if (deps.vue) return "VUE";
  if (deps.hono) return "HONO";
  if (deps.express) return "EXPRESS";
  return "REACT";
}

export function shouldImport(path: string, size: number): boolean {
  const parts = path.split("/");
  return (
    !parts.slice(0, -1).some((p) => SKIP_DIRS.has(p)) &&
    !SKIP_FILES.has(parts[parts.length - 1]) &&
    !BINARY.test(path) &&
    size <= MAX_FILE_BYTES
  );
}

// Same filename/extension split as path.parse() in path-to-json, so imported repos look like starters.
export function buildTree(rootName: string, files: { path: string; content: string }[]): TemplateFolder {
  const root: TemplateFolder = { folderName: rootName, items: [] };
  for (const { path, content } of files) {
    const parts = path.split("/");
    const name = parts.pop()!;
    let dir = root;
    for (const part of parts) {
      let next = dir.items.find((i): i is TemplateFolder => "folderName" in i && i.folderName === part);
      if (!next) {
        next = { folderName: part, items: [] };
        dir.items.push(next);
      }
      dir = next;
    }
    const dot = name.lastIndexOf(".");
    dir.items.push(
      dot > 0
        ? { filename: name.slice(0, dot), fileExtension: name.slice(dot + 1), content }
        : { filename: name, fileExtension: "", content }
    );
  }
  return root;
}

type TreeEntry = { path: string; type: string; size?: number };

export async function fetchGithubRepo(input: string) {
  const ref = parseRepo(input);
  if (!ref) throw new Error("Enter a repository as owner/repo or a github.com URL.");
  const api = `https://api.github.com/repos/${ref.owner}/${ref.repo}`;

  const meta = await fetch(api);
  if (meta.status === 404) throw new Error("Repository not found. Only public repositories can be imported.");
  if (meta.status === 403) throw new Error("GitHub rate limit reached. Try again in a few minutes.");
  if (!meta.ok) throw new Error(`GitHub returned ${meta.status}.`);
  const { name, description, default_branch: branch } = await meta.json();

  const treeRes = await fetch(`${api}/git/trees/${branch}?recursive=1`);
  if (!treeRes.ok) throw new Error(`Could not read the repository files (GitHub ${treeRes.status}).`);
  const { tree, truncated } = (await treeRes.json()) as { tree: TreeEntry[]; truncated: boolean };
  if (truncated) throw new Error("Repository is too large to import.");

  const blobs = tree.filter((e) => e.type === "blob" && shouldImport(e.path, e.size ?? 0));
  const total = blobs.reduce((n, b) => n + (b.size ?? 0), 0);
  if (blobs.length > MAX_FILES || total > MAX_TOTAL_BYTES) {
    throw new Error(`Repository is too large to import (max ${MAX_FILES} files / 3 MB of source).`);
  }

  const files: { path: string; content: string }[] = [];
  for (let i = 0; i < blobs.length; i += 10) {
    const batch = await Promise.all(
      blobs.slice(i, i + 10).map(async (b) => {
        const url = `https://raw.githubusercontent.com/${ref.owner}/${ref.repo}/${branch}/${b.path.split("/").map(encodeURIComponent).join("/")}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Could not download ${b.path} (${res.status}).`);
        return { path: b.path, content: await res.text() };
      })
    );
    files.push(...batch);
  }

  return {
    title: name as string,
    description: (description as string | null) ?? `Imported from github.com/${ref.owner}/${ref.repo}`,
    template: detectTemplate(files.find((f) => f.path === "package.json")?.content),
    content: buildTree(name, files),
  };
}

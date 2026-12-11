// Compares every compiler-owned file with src/generated/MANIFEST.json, so a regeneration never silently
// overwrites an edit. Exits 1 listing each file that was changed or deleted, and each file outside
// src/custom/ that the compiler did not write (a regeneration removes it). Operator code lives in src/custom/.
// Usage: node scripts/verify-generated.mjs [app dir]
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import process from "node:process";

const MANIFEST = "src/generated/MANIFEST.json";
/** Never compiler-owned: installed packages, the repository and the operator's code. */
const KEPT = ["node_modules/", ".git/", "src/custom/"];

/** A .gitignore line as a test on a POSIX path: `dir/` matches that folder at any depth, a name any file of that name. */
function ignoreTest(pattern) {
  const dir = pattern.endsWith("/");
  const body = (dir ? pattern.slice(0, -1) : pattern).replace(/^\//, "");
  const source = body
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, "[^/]*")
    .replace(/\?/g, "[^/]");
  const anchored = pattern.startsWith("/") || body.includes("/");
  const re = new RegExp(`${anchored ? "^" : "(^|/)"}${source}${dir ? "/" : "($|/)"}`);
  return (path) => re.test(path);
}

export function verify(appDir) {
  const manifestPath = join(appDir, MANIFEST);
  if (!existsSync(manifestPath)) return { problems: [`${MANIFEST} is missing`] };
  const { files } = JSON.parse(readFileSync(manifestPath, "utf8"));
  const gitignore = existsSync(join(appDir, ".gitignore"))
    ? readFileSync(join(appDir, ".gitignore"), "utf8")
    : "";
  const ignored = gitignore
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#") && !l.startsWith("!"))
    .map(ignoreTest);
  const skip = (path) => KEPT.some((k) => path.startsWith(k)) || ignored.some((test) => test(path));
  const problems = [];
  for (const [path, hash] of Object.entries(files)) {
    const full = join(appDir, path);
    if (!existsSync(full)) problems.push(`deleted: ${path}`);
    else if (createHash("sha256").update(readFileSync(full)).digest("hex") !== hash)
      problems.push(`changed: ${path}`);
  }
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      const rel = relative(appDir, full).split("\\").join("/");
      // A symbolic link to a folder (a shared node_modules) is skipped like the folder.
      if (skip(rel) || skip(`${rel}/`)) continue;
      if (entry.isDirectory()) walk(full);
      else if (rel !== MANIFEST && !Object.hasOwn(files, rel))
        problems.push(`not generated: ${rel}`);
    }
  };
  walk(appDir);
  return { problems: problems.sort() };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { problems } = verify(process.argv[2] ?? process.cwd());
  if (problems.length) {
    process.stderr.write(
      `${problems.length} file(s) differ from ${MANIFEST}; move operator code into src/custom/ before regenerating:\n${problems.map((p) => `  ${p}\n`).join("")}`,
    );
    process.exit(1);
  }
  process.stdout.write(`every compiler-owned file matches ${MANIFEST}\n`);
}

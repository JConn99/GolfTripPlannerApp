import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Second guard (the first, in playwright.config.ts, checks the env): NEXT_PUBLIC_* values are baked into the
// build, so a leftover build made with .env.local (the hosted dev project) would still talk to it.
// Refuse to run if the build mentions a hosted Supabase address.
function* files(dir: string): Generator<string> {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* files(path);
    else if (/\.(js|html|json|rsc)$/.test(name)) yield path;
  }
}

export default function globalSetup() {
  // Playwright runs from apps/web (where playwright.config.ts lives).
  const root = join(process.cwd(), ".next");
  for (const dir of ["static", "server"]) {
    const full = join(root, dir);
    try {
      statSync(full);
    } catch {
      throw new Error("No web build found. Build against the local stack first (see PROJECT.md, Running tests locally).");
    }
    for (const file of files(full)) {
      if (readFileSync(file, "utf8").includes(".supabase.co")) {
        throw new Error(
          `The web build points at a hosted Supabase project (found in ${file}). ` +
            "Rebuild with the local stack's URL and key on the command line, then run the browser tests again.",
        );
      }
    }
  }
}

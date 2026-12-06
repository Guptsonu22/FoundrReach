// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

function walkFiles(dir: string, exts: string[]): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

describe("Phase 9 Static QA Audit: Routes, Links & Config", () => {
  it("contains zero dead hash links and all internal static links target existing pages", () => {
    const pageFiles = walkFiles(path.join(ROOT, "app"), ["page.tsx"]);
    const routes = new Set(
      pageFiles.map((file) => {
        const rel = path
          .relative(path.join(ROOT, "app"), path.dirname(file))
          .replace(/\\/g, "/");
        const clean = `/${rel}`
          .replace(/\/\([^)]+\)/g, "")
          .replace(/^\/\./, "/")
          .replace(/\/+/g, "/");
        return clean === "" ? "/" : clean;
      })
    );

    const tsxFiles = [
      ...walkFiles(path.join(ROOT, "app"), [".tsx"]),
      ...walkFiles(path.join(ROOT, "components"), [".tsx"]),
      ...walkFiles(path.join(ROOT, "features"), [".tsx"]),
    ];

    const brokenLinks: string[] = [];
    const placeholderHrefs: string[] = [];

    for (const file of tsxFiles) {
      const content = fs.readFileSync(file, "utf-8");
      const rel = path.relative(ROOT, file).replace(/\\/g, "/");

      if (/href=["']\s*#?\s*["']/.test(content)) {
        placeholderHrefs.push(rel);
      }

      const matches = content.matchAll(/href=["'](\/[^"'?#]*)["']/g);
      for (const m of matches) {
        const target = m[1];
        if (!routes.has(target)) {
          brokenLinks.push(`${rel} -> ${target}`);
        }
      }
    }

    expect(placeholderHrefs).toEqual([]);
    expect(brokenLinks).toEqual([]);
  });

  it("ensures every interactive Button/button element has an action or navigation wrapper", () => {
    const tsxFiles = [
      ...walkFiles(path.join(ROOT, "app"), [".tsx"]),
      ...walkFiles(path.join(ROOT, "components"), [".tsx"]),
      ...walkFiles(path.join(ROOT, "features"), [".tsx"]),
    ];

    const deadButtons: string[] = [];

    for (const file of tsxFiles) {
      const lines = fs.readFileSync(file, "utf-8").split(/\r?\n/);
      const rel = path.relative(ROOT, file).replace(/\\/g, "/");

      for (let i = 0; i < lines.length; i += 1) {
        if (/<(Button|button)\b/.test(lines[i])) {
          const prevContext = lines.slice(Math.max(0, i - 5), i).join(" ");
          const block = lines.slice(i, Math.min(lines.length, i + 15)).join(" ");
          const hasHandlerOrWrapper =
            /onClick=/.test(block) ||
            /type="submit"/.test(block) ||
            /<Link\b|<DialogTrigger\b|<DropdownMenuTrigger\b|<a\b/.test(prevContext);

          if (!hasHandlerOrWrapper) {
            deadButtons.push(`${rel}:${i + 1}`);
          }
        }
      }
    }

    expect(deadButtons).toEqual([]);
  });

  it("documents required env keys in .env.example and protects secrets in .gitignore", () => {
    const envExample = fs.readFileSync(path.join(ROOT, ".env.example"), "utf-8");
    const requiredKeys = [
      "NEXT_PUBLIC_APP_MODE",
      "NEXT_PUBLIC_APP_URL",
      "NEXT_PUBLIC_SUPABASE_URL",
      "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      "SUPABASE_SERVICE_ROLE_KEY",
      "TEST_EMAIL_TO",
      "SMTP_HOST",
      "SMTP_USER",
      "SMTP_PASS",
      "FOUNDRREACH_ENABLE_LOCAL_EMBEDDINGS",
      "FOUNDRREACH_EMBEDDING_MODEL",
    ];

    for (const key of requiredKeys) {
      expect(envExample).toContain(`${key}=`);
    }

    const gitignore = fs.readFileSync(path.join(ROOT, ".gitignore"), "utf-8");
    expect(gitignore).toContain(".env.local");
    expect(gitignore).toContain(".env");
  });
});

import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync, existsSync } from "fs";
import { join, relative, resolve } from "path";

/**
 * Invariant: only the user writes their intention.
 *
 * The weekly memory pass detects that someone's focus has drifted, and the
 * founder dashboard shows what it found — but neither may edit the
 * `intentions` table. The natural "improvement" to this feature is to make
 * detection apply the change, and that is precisely the regression to prevent:
 * silently rewriting a user's stated goal fails the trusted-friend test, and a
 * founder approving it on their behalf is the same act with a human in front
 * of it.
 *
 * This is a source-level guard rather than a behavioral one on purpose. The
 * write it forbids would live inside a Supabase call chain behind an LLM
 * response, where a mock-based test is easy to make pass without the invariant
 * actually holding.
 *
 * It is deny-by-default: every source file is scanned, and a write to
 * `intentions` anywhere outside ALLOWED_WRITERS fails. A new cron, route or
 * helper that starts writing intentions is caught without anyone having to
 * remember to list it here.
 */

const WRITE_METHODS = ["insert", "update", "upsert", "delete"] as const;

/**
 * The only places allowed to write intentions, and why. Adding an entry here
 * is a product decision, not a test fix — the writer must be the user acting
 * on their own account (or a fake simulator persona).
 */
const ALLOWED_WRITERS: Record<string, { functions: string[]; why: string }> = {
  "src/lib/onboarding/actions.ts": {
    functions: ["createInitialIntention", "updateIntention"],
    why:
      "the onboarding intention step and the dashboard edit dialog — the " +
      "logged-in user writing their own intention through RLS",
  },
  "src/lib/simulator/personas.ts": {
    functions: ["*"],
    why: "seeds fake is_test personas for the founder simulator, never real users",
  },
};

/** Directories scanned for writes. */
const SCAN_ROOTS = ["src", "scripts"];

function read(relPath: string): string {
  return readFileSync(resolve(process.cwd(), relPath), "utf8");
}

/**
 * Strip comments so prose explaining why a thing is forbidden doesn't read as
 * the forbidden thing.
 */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
}

function sourceFiles(): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      if (name === "node_modules" || name.startsWith(".")) continue;
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(ts|tsx|js|mjs|cjs)$/.test(name) && !/\.(test|spec)\./.test(name))
        out.push(relative(process.cwd(), full).split("\\").join("/"));
    }
  };
  for (const root of SCAN_ROOTS) {
    const abs = resolve(process.cwd(), root);
    if (existsSync(abs)) walk(abs);
  }
  return out;
}

interface IntentionWrite {
  file: string;
  method: string;
  /** Nearest enclosing top-level function, if any. */
  fn: string | null;
}

/**
 * Find every `.from("intentions")` followed, within the same statement, by a
 * write method — and the function it sits in.
 */
function intentionWrites(file: string): IntentionWrite[] {
  const source = stripComments(read(file));
  const writes: IntentionWrite[] = [];
  const marker = /\.from\(\s*["'`]intentions["'`]\s*\)/g;
  let match: RegExpExecArray | null;
  while ((match = marker.exec(source)) !== null) {
    const rest = source.slice(match.index + match[0].length);
    const end = rest.indexOf(";");
    const chain = end === -1 ? rest.slice(0, 400) : rest.slice(0, end);
    const before = source.slice(0, match.index);
    const fns = [
      ...before.matchAll(
        /(?:function\s+(\w+)\s*\(|(?:const|let)\s+(\w+)\s*=\s*(?:async\s*)?\()/g,
      ),
    ];
    const last = fns.at(-1);
    const fn = last ? (last[1] ?? last[2] ?? null) : null;
    for (const method of WRITE_METHODS) {
      if (chain.includes(`.${method}(`)) writes.push({ file, method, fn });
    }
  }
  return writes;
}

const allWrites = sourceFiles().flatMap(intentionWrites);

describe("intention authorship", () => {
  it("the scanner actually finds the known writers (guards against a silent no-op)", () => {
    const files = new Set(allWrites.map((w) => w.file));
    for (const file of Object.keys(ALLOWED_WRITERS)) {
      expect(
        files.has(file),
        `${file} is an allowed intention writer but the scan found no write ` +
          `in it. Either it moved (update ALLOWED_WRITERS) or the scanner broke.`,
      ).toBe(true);
    }
  });

  it("nothing outside the allow-list writes to intentions", () => {
    const offenders = allWrites.filter((w) => {
      const allowed = ALLOWED_WRITERS[w.file];
      if (!allowed) return true;
      if (allowed.functions.includes("*")) return false;
      return !w.fn || !allowed.functions.includes(w.fn);
    });
    expect(
      offenders.map((w) => `${w.file} → .${w.method}() in ${w.fn ?? "top level"}`),
      "Only the user changes their own intention — detection nudges, it never " +
        "writes. If this is genuinely the user acting on their own account, add " +
        "it to ALLOWED_WRITERS with a reason; otherwise remove the write.",
    ).toEqual([]);
  });

  it("the founder route offers no way to apply a detected shift", () => {
    const route = stripComments(
      read("src/app/api/founder/intention-shifts/route.ts"),
    );
    expect(route).not.toContain('"approve"');
    expect(route).toContain('"dismiss"');
  });

  it("detection records a nudge rather than a pending approval", () => {
    const memory = stripComments(read("src/lib/ai/memory.ts"));
    expect(memory).toContain('status: "notified"');
    expect(memory).not.toContain('status: "pending"');
  });
});

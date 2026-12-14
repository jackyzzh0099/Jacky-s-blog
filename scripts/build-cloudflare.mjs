import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { constants, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";

const root = realpathSync(process.cwd());
// OpenNext embeds absolute paths in generated JavaScript on Windows.
const needsStaging = process.platform === "win32" && /['#]/.test(root);
const stageRoot = needsStaging ? resolve(process.env.BLOG_BUILD_STAGE_DIR || tmpdir()) : null;
if (stageRoot) mkdirSync(stageRoot, { recursive: true });
const workspace = stageRoot ? mkdtempSync(join(realpathSync(stageRoot), "notes-build-")) : root;

function removeGenerated(parent, directory) {
  if (!existsSync(directory)) return;
  if (!realpathSync(directory).startsWith(realpathSync(parent) + sep)) {
    throw new Error("Refusing to remove files outside the build directory: " + directory);
  }
  rmSync(directory, { recursive: true, force: true });
}

function run(entry, args, env) {
  const result = spawnSync(process.execPath, [join(workspace, entry), ...args], {
    cwd: workspace, env, stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("Build failed in " + entry);
}

try {
  if (stageRoot) {
    if (/['#]/.test(workspace)) {
      throw new Error("Set BLOG_BUILD_STAGE_DIR to a writable directory without # or apostrophes.");
    }
    for (const file of [
      "src", "public", "node_modules", "migrations", "package.json", "package-lock.json",
      "next.config.ts", "open-next.config.ts", "postcss.config.js", "tailwind.config.ts",
      "tsconfig.json", "wrangler.jsonc",
    ]) {
      cpSync(join(root, file), join(workspace, file), { recursive: true, mode: constants.COPYFILE_FICLONE });
    }
  }

  const scratch = join(workspace, ".wrangler", "build-tmp");
  mkdirSync(scratch, { recursive: true });
  const env = {
    ...process.env,
    TEMP: scratch,
    TMP: scratch,
    TMPDIR: scratch,
    NEXT_TELEMETRY_DISABLED: "1",
    NEXT_DEPLOYMENT_ID: process.env.NEXT_DEPLOYMENT_ID || randomUUID(),
    NEXT_PRIVATE_STANDALONE: "true",
    WRANGLER_SEND_METRICS: "false",
    WRANGLER_LOG_PATH: join(workspace, ".wrangler", "build.log"),
  };
  run("node_modules/next/dist/bin/next", ["build"], env);
  const standalone = join(workspace, ".next", "standalone");
  for (const file of readdirSync(standalone)) {
    if (/^\.env(?:\.|$)/.test(file)) rmSync(join(standalone, file));
  }
  run("node_modules/@opennextjs/cloudflare/dist/cli/index.js", ["build", "--skipNextBuild"], env);

  if (stageRoot) {
    const output = join(root, ".open-next");
    removeGenerated(root, output);
    cpSync(join(workspace, ".open-next"), output, { recursive: true, mode: constants.COPYFILE_FICLONE });
  }
} finally {
  if (stageRoot) removeGenerated(stageRoot, workspace);
}

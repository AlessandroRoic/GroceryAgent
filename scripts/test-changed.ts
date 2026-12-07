import { execSync } from "node:child_process";

import { baseBranch, isMain, runMain } from "./lib.ts";

function main(): void {
  execSync(`pnpm --filter @grocery-agent/frontend exec vitest run --changed ${baseBranch()}`, {
    stdio: "inherit",
  });
}

if (isMain(import.meta.url)) {
  runMain(main);
}

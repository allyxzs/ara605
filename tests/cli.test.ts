import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");

function rodar(...args: string[]): string {
  return execFileSync(join(raiz, "bin", "ara605"), args, { encoding: "utf-8" });
}

test("CLI: versão, demo, proxima, descrever, tarefas", () => {
  assert.ok(rodar("--version").includes("ara605 1.0.0"));
  const demo = rodar("demo");
  assert.ok(demo.includes("137 execuções simuladas"));
  assert.ok(demo.includes("••••3a9c"));
  assert.ok(!demo.includes("demo_token_7f3a9c"));
  assert.ok(rodar("proxima", "0 9 * * 1-5", "2026-12-15T00:00:00Z", "1")
    .includes("2026-12-15T09:00:00.000Z"));
  assert.ok(rodar("descrever", "0 2 * * *").includes("às 02:00"));
  assert.ok(rodar("validar", "*/15 * * * *").includes("válida"));
  assert.ok(rodar("tarefas", join(raiz, "exemplo", "tarefas.json"))
    .includes("Conflitos em 7 dias: 15"));
  assert.ok(rodar("grafico").includes("<svg"));
});

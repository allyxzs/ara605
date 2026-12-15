import assert from "node:assert/strict";
import test from "node:test";
import { criarServidor } from "../src/servidor.ts";

async function comServidor(fn: (base: string) => Promise<void>): Promise<void> {
  const servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const endereco = servidor.address();
  assert.ok(endereco && typeof endereco === "object");
  try {
    await fn(`http://127.0.0.1:${endereco.port}`);
  } finally {
    servidor.close();
  }
}

test("health, UI e demo", async () => {
  await comServidor(async (base) => {
    const health = await (await fetch(`${base}/api/health`)).json() as any;
    assert.equal(health.agente, "ara605");
    assert.equal(health.porta, 6050);

    const ui = await (await fetch(`${base}/`)).text();
    assert.ok(ui.includes("Agendador Universal"));
    assert.ok(ui.includes("mostrador"));

    const demo = await (await fetch(`${base}/api/demo`)).json() as any;
    assert.equal(demo.totalExecucoes7Dias, 137);
    assert.equal(demo.tarefas.length, 5);
    assert.ok(!JSON.stringify(demo).includes("demo_token_7f3a9c"));
  });
});

test("POST /api/proxima calcula e valida", async () => {
  await comServidor(async (base) => {
    const resp = await fetch(`${base}/api/proxima`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cron: "30 6 * * 1-5", quantidade: 2 }),
    });
    assert.equal(resp.status, 200);
    const corpo = await resp.json() as any;
    assert.equal(corpo.descricao, "às 06:30, de segunda a sexta");
    assert.deepEqual(corpo.proximas, [
      "2026-12-15T06:30:00.000Z",
      "2026-12-16T06:30:00.000Z",
    ]);

    const invalida = await fetch(`${base}/api/proxima`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cron: "99 * * * *" }),
    });
    assert.equal(invalida.status, 400);
  });
});

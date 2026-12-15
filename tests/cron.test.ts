import assert from "node:assert/strict";
import test from "node:test";
import {
  analisarCron, casaCron, descreverCron, detectarConflitos,
  mascararComando, proximasOcorrencias,
} from "../src/cron.ts";
import { BASE_DEMO, rodarDemo, TAREFAS_DEMO } from "../src/demo.ts";
import { gerarGraficoSVG } from "../src/grafico.ts";

test("próximas ocorrências de dias úteis", () => {
  const prox = proximasOcorrencias("0 9 * * 1-5", BASE_DEMO, 3)
    .map((d) => d.toISOString());
  assert.deepEqual(prox, [
    "2026-12-15T09:00:00.000Z",
    "2026-12-16T09:00:00.000Z",
    "2026-12-17T09:00:00.000Z",
  ]);
});

test("passo e faixa de horas", () => {
  const prox = proximasOcorrencias("*/30 8-18 * * 1-5", BASE_DEMO, 4)
    .map((d) => d.toISOString());
  assert.deepEqual(prox, [
    "2026-12-15T08:00:00.000Z",
    "2026-12-15T08:30:00.000Z",
    "2026-12-15T09:00:00.000Z",
    "2026-12-15T09:30:00.000Z",
  ]);
});

test("lista de horas e domingo como 0 ou 7", () => {
  assert.equal(
    proximasOcorrencias("0 10,15 * * *", BASE_DEMO, 2)[1].toISOString(),
    "2026-12-15T15:00:00.000Z",
  );
  const dom0 = proximasOcorrencias("30 3 * * 0", BASE_DEMO, 1)[0].toISOString();
  const dom7 = proximasOcorrencias("30 3 * * 7", BASE_DEMO, 1)[0].toISOString();
  assert.equal(dom0, "2026-12-20T03:30:00.000Z");
  assert.equal(dom7, dom0);
});

test("nomes de mês e dia da semana (en e pt)", () => {
  assert.equal(
    proximasOcorrencias("0 0 1 JAN *", BASE_DEMO, 1)[0].toISOString(),
    "2027-01-01T00:00:00.000Z",
  );
  assert.equal(
    proximasOcorrencias("0 8 * * SEG", BASE_DEMO, 1)[0].toISOString(),
    "2026-12-21T08:00:00.000Z",
  );
});

test("regra clássica: dia do mês OU dia da semana quando ambos restritos", () => {
  const cron = analisarCron("0 12 20 * 1"); // dia 20 ou segunda
  assert.ok(casaCron(cron, new Date("2026-12-21T12:00:00Z"))); // segunda
  assert.ok(casaCron(cron, new Date("2026-12-20T12:00:00Z"))); // dia 20 (domingo)
  assert.ok(!casaCron(cron, new Date("2026-12-22T12:00:00Z"))); // terça, dia 22
});

test("expressões inválidas são recusadas com motivo", () => {
  assert.throws(() => analisarCron("0 9 * *"), /5 campos/);
  assert.throws(() => analisarCron("61 9 * * *"), /fora do limite/);
  assert.throws(() => analisarCron("0 25 * * *"), /fora do limite/);
  assert.throws(() => analisarCron("*/0 * * * *"), /passo inválido/);
  assert.throws(() => analisarCron("0 9 * * XYZ"), /valor inválido/);
});

test("descrições em pt-BR", () => {
  assert.equal(descreverCron("0 2 * * *"), "às 02:00, todos os dias");
  assert.equal(descreverCron("0 9 * * 1-5"), "às 09:00, de segunda a sexta");
  assert.equal(descreverCron("30 3 * * 0"), "às 03:30, aos domingos");
  assert.equal(descreverCron("0 10,15 * * *"), "às 10:00, 15:00, todos os dias");
});

test("demo determinística: totais e conflitos", () => {
  const r = rodarDemo();
  assert.equal(r.totalExecucoes7Dias, 137);
  assert.equal(r.conflitos7Dias, 15);
  const porNome = Object.fromEntries(r.tarefas.map((t) => [t.nome, t.execucoes7Dias]));
  assert.deepEqual(porNome, {
    "Backup das fotos": 7,
    "Relatório da manhã": 5,
    "Limpeza semanal": 1,
    "Sincronizar notas": 110,
    "Lembrete de água": 14,
  });
  assert.equal(r.primeirosConflitos[0].instante, "2026-12-15T09:00:00.000Z");
});

test("conflitos detectados entre tarefas", () => {
  const conflitos = detectarConflitos([
    { nome: "A", cron: "0 9 * * *", comando: "a" },
    { nome: "B", cron: "0 9 * * 1-5", comando: "b" },
  ], BASE_DEMO, 7);
  assert.equal(conflitos.length, 5);
  assert.deepEqual(conflitos[0].tarefas, ["A", "B"]);
  assert.equal(detectarConflitos(TAREFAS_DEMO.slice(0, 1), BASE_DEMO, 7).length, 0);
});

test("segredos mascarados no comando", () => {
  assert.equal(
    mascararComando("notas sync --token=demo_token_7f3a9c"),
    "notas sync --token=••••3a9c",
  );
  assert.equal(mascararComando("curl -H 'Bearer abcdef1234'"), "curl -H 'Bearer ••••1234'");
  assert.equal(mascararComando("backup --destino disco"), "backup --destino disco");
});

test("gráfico determinístico", () => {
  const a = gerarGraficoSVG();
  assert.equal(a, gerarGraficoSVG());
  assert.ok(a.includes("137") && a.includes("Sincronizar"));
});

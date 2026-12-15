import {
  descreverCron, detectarConflitos, mascararComando,
  ocorrenciasNaJanela, proximasOcorrencias, type Tarefa,
} from "./cron.ts";

/** Base fixa da demo: terça-feira, 2026-12-15 00:00 UTC. */
export const BASE_DEMO = new Date("2026-12-15T00:00:00Z");

export const TAREFAS_DEMO: Tarefa[] = [
  { nome: "Backup das fotos", cron: "0 2 * * *", comando: "backup-local --destino disco-externo" },
  { nome: "Relatório da manhã", cron: "0 9 * * 1-5", comando: "relatorio --enviar-para-equipe" },
  { nome: "Limpeza semanal", cron: "30 3 * * 0", comando: "limpar-temporarios --dias 30" },
  { nome: "Sincronizar notas", cron: "*/30 8-18 * * 1-5", comando: "notas sync --token=demo_token_7f3a9c" },
  { nome: "Lembrete de água", cron: "0 10,15 * * *", comando: "lembrete agua" },
];

export interface ResumoTarefa {
  nome: string;
  cron: string;
  descricao: string;
  comandoMascarado: string;
  proximas: string[];
  execucoes7Dias: number;
}

export interface ResumoDemo {
  base: string;
  tarefas: ResumoTarefa[];
  totalExecucoes7Dias: number;
  conflitos7Dias: number;
  primeirosConflitos: { instante: string; tarefas: string[] }[];
}

export function rodarDemo(): ResumoDemo {
  const fim = new Date(BASE_DEMO.getTime() + 7 * 24 * 60 * 60 * 1000);
  const tarefas = TAREFAS_DEMO.map((t) => ({
    nome: t.nome,
    cron: t.cron,
    descricao: descreverCron(t.cron),
    comandoMascarado: mascararComando(t.comando),
    proximas: proximasOcorrencias(t.cron, BASE_DEMO, 3).map((d) => d.toISOString()),
    execucoes7Dias: ocorrenciasNaJanela(t.cron, BASE_DEMO, fim).length,
  }));
  const conflitos = detectarConflitos(TAREFAS_DEMO, BASE_DEMO, 7);
  return {
    base: BASE_DEMO.toISOString(),
    tarefas,
    totalExecucoes7Dias: tarefas.reduce((s, t) => s + t.execucoes7Dias, 0),
    conflitos7Dias: conflitos.length,
    primeirosConflitos: conflitos.slice(0, 3),
  };
}

export function imprimirDemo(): void {
  const r = rodarDemo();
  console.log("ARA 605 Agendador Universal — demonstração offline (simulação, nada é executado)");
  console.log(`Base fixa: ${r.base} (terça-feira) · janela de 7 dias`);
  for (const t of r.tarefas) {
    console.log(`\n${t.nome}  [${t.cron}]  ${t.descricao}`);
    console.log(`  comando (mascarado): ${t.comandoMascarado}`);
    console.log(`  próximas: ${t.proximas.join("  ")}`);
    console.log(`  execuções em 7 dias: ${t.execucoes7Dias}`);
  }
  console.log(`\nTotal: ${r.totalExecucoes7Dias} execuções simuladas em 7 dias; ${r.conflitos7Dias} conflito(s) de horário.`);
  for (const c of r.primeirosConflitos) {
    console.log(`  conflito ${c.instante}: ${c.tarefas.join(" + ")}`);
  }
  console.log("Execução real só com o comando que você indicar explicitamente (ara605 executar -- ...).");
}

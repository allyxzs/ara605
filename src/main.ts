import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import {
  analisarCron, descreverCron, detectarConflitos, mascararComando,
  proximasOcorrencias, type Tarefa,
} from "./cron.ts";
import { BASE_DEMO, imprimirDemo } from "./demo.ts";
import { gerarGraficoSVG } from "./grafico.ts";
import { servir } from "./servidor.ts";

const VERSAO = "1.0.0";
const AJUDA = `ARA 605 Agendador Universal — tarefas programadas (local e privado).

Uso:
  ara605 demo                                simulação offline determinística
  ara605 grafico [arquivo.svg]               gráfico SVG da demo
  ara605 serve [--porta 6050]                torre do relógio em 127.0.0.1
  ara605 proxima "<cron>" [base-ISO] [n]     próximas ocorrências (padrão: base da demo, n=5)
  ara605 descrever "<cron>"                  descrição em pt-BR
  ara605 validar "<cron>"                    confere a sintaxe
  ara605 tarefas <arquivo.json>              simula tarefas [{nome,cron,comando}] e aponta conflitos
  ara605 executar -- <comando> [args...]     executa AGORA, só o comando que você indicar
  ara605 --version | --help

Exemplo: ara605 proxima "0 9 * * 1-5"
Segredos em comandos aparecem mascarados (••••1234). Nada roda sozinho:
a demo e a simulação não executam comando algum.`;

function falhar(mensagem: string): never {
  console.error("erro:", mensagem);
  process.exit(1);
}

const [comando, ...args] = process.argv.slice(2);

try {
  switch (comando) {
    case undefined:
    case "--help":
    case "-h":
    case "help":
      console.log(AJUDA);
      break;
    case "--version":
    case "version":
      console.log("ara605", VERSAO);
      break;
    case "demo":
      imprimirDemo();
      break;
    case "grafico": {
      const svg = gerarGraficoSVG();
      if (args[0]) {
        writeFileSync(args[0], svg);
        console.log("gráfico gravado em", args[0]);
      } else {
        process.stdout.write(svg);
      }
      break;
    }
    case "serve": {
      const i = args.indexOf("--porta");
      servir(i >= 0 ? Number(args[i + 1]) : 6050);
      break;
    }
    case "proxima": {
      if (!args[0]) falhar('informe a expressão cron, ex.: ara605 proxima "0 9 * * 1-5"');
      const base = args[1] ? new Date(args[1]) : BASE_DEMO;
      if (Number.isNaN(base.getTime())) falhar("base inválida (use ISO 8601)");
      const n = args[2] ? Number(args[2]) : 5;
      console.log(`${args[0]} — ${descreverCron(args[0])}`);
      for (const d of proximasOcorrencias(args[0], base, n)) console.log(d.toISOString());
      break;
    }
    case "descrever":
      if (!args[0]) falhar("informe a expressão cron");
      console.log(descreverCron(args[0]));
      break;
    case "validar":
      if (!args[0]) falhar("informe a expressão cron");
      analisarCron(args[0]);
      console.log(`válida: ${args[0]} — ${descreverCron(args[0])}`);
      break;
    case "tarefas": {
      if (!args[0]) falhar("informe o arquivo JSON de tarefas");
      const tarefas = JSON.parse(readFileSync(args[0], "utf-8")) as Tarefa[];
      for (const t of tarefas) {
        const prox = proximasOcorrencias(t.cron, BASE_DEMO, 1)[0].toISOString();
        console.log(`${t.nome} [${t.cron}] ${descreverCron(t.cron)}`);
        console.log(`  próxima (base demo): ${prox} · comando: ${mascararComando(t.comando)}`);
      }
      const conflitos = detectarConflitos(tarefas, BASE_DEMO, 7);
      console.log(`Conflitos em 7 dias: ${conflitos.length}`);
      for (const c of conflitos.slice(0, 5)) {
        console.log(`  ${c.instante}: ${c.tarefas.join(" + ")}`);
      }
      break;
    }
    case "executar": {
      const resto = args[0] === "--" ? args.slice(1) : args;
      if (resto.length === 0) falhar("informe o comando: ara605 executar -- <comando> [args...]");
      console.log("executando (indicado por você):", mascararComando(resto.join(" ")));
      const r = spawnSync(resto[0], resto.slice(1), { stdio: "inherit" });
      process.exit(r.status ?? 1);
      break;
    }
    default:
      console.error(`comando desconhecido: ${comando}\n\n${AJUDA}`);
      process.exit(2);
  }
} catch (erro) {
  falhar(erro instanceof Error ? erro.message : String(erro));
}

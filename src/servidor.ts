import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { descreverCron, proximasOcorrencias } from "./cron.ts";
import { BASE_DEMO, rodarDemo } from "./demo.ts";
import { PAGINA_HTML } from "./pagina.ts";

function json(res: ServerResponse, status: number, corpo: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(corpo));
}

async function lerCorpo(req: IncomingMessage): Promise<string> {
  const partes: Buffer[] = [];
  let total = 0;
  for await (const parte of req) {
    total += (parte as Buffer).length;
    if (total > 1_000_000) throw new Error("corpo grande demais");
    partes.push(parte as Buffer);
  }
  return Buffer.concat(partes).toString("utf-8");
}

export function criarServidor() {
  return createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    try {
      if (req.method === "GET" && url.pathname === "/") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(PAGINA_HTML);
      } else if (req.method === "GET" && url.pathname === "/api/health") {
        json(res, 200, { status: "ok", agente: "ara605", nome: "Agendador Universal", porta: 6050 });
      } else if (req.method === "GET" && url.pathname === "/api/demo") {
        json(res, 200, rodarDemo());
      } else if (req.method === "POST" && url.pathname === "/api/proxima") {
        const corpo = JSON.parse(await lerCorpo(req)) as {
          cron?: string; base?: string; quantidade?: number;
        };
        if (!corpo.cron) {
          json(res, 400, { erro: "informe o campo cron" });
          return;
        }
        const base = corpo.base ? new Date(corpo.base) : BASE_DEMO;
        if (Number.isNaN(base.getTime())) {
          json(res, 400, { erro: "base inválida (use ISO 8601)" });
          return;
        }
        const quantidade = Math.min(Math.max(corpo.quantidade ?? 5, 1), 50);
        json(res, 200, {
          cron: corpo.cron,
          descricao: descreverCron(corpo.cron),
          base: base.toISOString(),
          proximas: proximasOcorrencias(corpo.cron, base, quantidade)
            .map((d) => d.toISOString()),
        });
      } else {
        json(res, 404, { erro: "rota não encontrada" });
      }
    } catch (erro) {
      json(res, 400, { erro: erro instanceof Error ? erro.message : String(erro) });
    }
  });
}

export function servir(porta = 6050): void {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 605 Agendador Universal em http://127.0.0.1:${porta} (só localhost)`);
  });
}

// Parser e avaliador de expressões cron de 5 campos (minuto hora dia-do-mês
// mês dia-da-semana), só stdlib. Horários tratados em UTC para a demo ser
// determinística em qualquer máquina; o rótulo de fuso é só exibição.

export interface CronAnalisado {
  expressao: string;
  minutos: Set<number>;
  horas: Set<number>;
  diasMes: Set<number>;
  meses: Set<number>;
  diasSemana: Set<number>; // 0 = domingo
  diaMesRestrito: boolean;
  diaSemanaRestrito: boolean;
}

const MESES: Record<string, number> = {
  JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6,
  JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12,
};
const DIAS: Record<string, number> = {
  SUN: 0, MON: 1, TUE: 2, WED: 3, THU: 4, FRI: 5, SAT: 6,
  DOM: 0, SEG: 1, TER: 2, QUA: 3, QUI: 4, SEX: 5, SAB: 6,
};

function valor(token: string, nomes: Record<string, number> | undefined, campo: string): number {
  const t = token.trim().toUpperCase();
  if (nomes && t in nomes) return nomes[t];
  if (!/^\d+$/.test(t)) throw new Error(`valor inválido em ${campo}: "${token}"`);
  return Number(t);
}

function analisarCampo(
  texto: string, min: number, max: number, campo: string,
  nomes?: Record<string, number>,
): Set<number> {
  const resultado = new Set<number>();
  for (const parte of texto.split(",")) {
    const [faixa, passoTexto] = parte.split("/");
    const passo = passoTexto === undefined ? 1 : Number(passoTexto);
    if (!Number.isInteger(passo) || passo < 1) {
      throw new Error(`passo inválido em ${campo}: "${parte}"`);
    }
    let inicio: number, fim: number;
    if (faixa === "*") {
      inicio = min; fim = max;
    } else if (faixa.includes("-")) {
      const [a, b] = faixa.split("-");
      inicio = valor(a, nomes, campo);
      fim = valor(b, nomes, campo);
    } else {
      inicio = fim = valor(faixa, nomes, campo);
      if (passoTexto !== undefined) fim = max; // "2/15" = de 2 até o fim, de 15 em 15
    }
    if (inicio < min || fim > max || inicio > fim) {
      throw new Error(`faixa fora do limite em ${campo}: "${parte}" (permitido ${min}-${max})`);
    }
    for (let v = inicio; v <= fim; v += passo) resultado.add(v);
  }
  if (resultado.size === 0) throw new Error(`campo vazio: ${campo}`);
  return resultado;
}

/** Analisa uma expressão cron de 5 campos; lança Error com motivo claro. */
export function analisarCron(expressao: string): CronAnalisado {
  const campos = expressao.trim().split(/\s+/);
  if (campos.length !== 5) {
    throw new Error(`cron precisa de 5 campos (minuto hora dia mês dia-da-semana); vieram ${campos.length}`);
  }
  const diasSemana = analisarCampo(campos[4], 0, 7, "dia-da-semana", DIAS);
  if (diasSemana.has(7)) { diasSemana.delete(7); diasSemana.add(0); } // 7 = domingo
  return {
    expressao: campos.join(" "),
    minutos: analisarCampo(campos[0], 0, 59, "minuto"),
    horas: analisarCampo(campos[1], 0, 23, "hora"),
    diasMes: analisarCampo(campos[2], 1, 31, "dia-do-mês"),
    meses: analisarCampo(campos[3], 1, 12, "mês", MESES),
    diasSemana,
    diaMesRestrito: campos[2] !== "*",
    diaSemanaRestrito: campos[4] !== "*",
  };
}

/** O instante (precisão de minuto, UTC) casa com a expressão? */
export function casaCron(cron: CronAnalisado, quando: Date): boolean {
  if (!cron.minutos.has(quando.getUTCMinutes())) return false;
  if (!cron.horas.has(quando.getUTCHours())) return false;
  if (!cron.meses.has(quando.getUTCMonth() + 1)) return false;
  const diaMesOk = cron.diasMes.has(quando.getUTCDate());
  const diaSemanaOk = cron.diasSemana.has(quando.getUTCDay());
  // Regra clássica do cron: com os dois campos restritos, basta um casar.
  if (cron.diaMesRestrito && cron.diaSemanaRestrito) return diaMesOk || diaSemanaOk;
  if (cron.diaMesRestrito) return diaMesOk;
  if (cron.diaSemanaRestrito) return diaSemanaOk;
  return true;
}

/** Próximas `quantidade` ocorrências estritamente depois de `base`. */
export function proximasOcorrencias(
  expressao: string, base: Date, quantidade: number,
): Date[] {
  const cron = analisarCron(expressao);
  const achadas: Date[] = [];
  const cursor = new Date(base.getTime());
  cursor.setUTCSeconds(0, 0);
  cursor.setUTCMinutes(cursor.getUTCMinutes() + 1);
  const limite = 5 * 366 * 24 * 60; // até ~5 anos de minutos
  for (let i = 0; i < limite && achadas.length < quantidade; i++) {
    if (casaCron(cron, cursor)) achadas.push(new Date(cursor.getTime()));
    cursor.setUTCMinutes(cursor.getUTCMinutes() + 1);
  }
  if (achadas.length < quantidade) {
    throw new Error(`só achei ${achadas.length} ocorrência(s) em 5 anos para "${expressao}"`);
  }
  return achadas;
}

/** Ocorrências dentro de uma janela [inicio, fim). */
export function ocorrenciasNaJanela(expressao: string, inicio: Date, fim: Date): Date[] {
  const cron = analisarCron(expressao);
  const achadas: Date[] = [];
  const cursor = new Date(inicio.getTime());
  cursor.setUTCSeconds(0, 0);
  while (cursor < fim) {
    if (casaCron(cron, cursor)) achadas.push(new Date(cursor.getTime()));
    cursor.setUTCMinutes(cursor.getUTCMinutes() + 1);
  }
  return achadas;
}

const NOMES_DIA = ["domingos", "segundas", "terças", "quartas", "quintas", "sextas", "sábados"];
const NOMES_MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

function listaOrdenada(s: Set<number>): number[] {
  return [...s].sort((a, b) => a - b);
}

function dois(n: number): string { return String(n).padStart(2, "0"); }

/** Descrição em pt-BR dos padrões mais comuns; honesta nos demais. */
export function descreverCron(expressao: string): string {
  const c = analisarCron(expressao);
  const minutos = listaOrdenada(c.minutos);
  const horas = listaOrdenada(c.horas);
  let quando: string;
  if (minutos.length === 1 && horas.length === 1) {
    quando = `às ${dois(horas[0])}:${dois(minutos[0])}`;
  } else if (minutos.length > 1 && minutos.every((m, i) => i === 0 || m - minutos[i - 1] === minutos[1] - minutos[0])) {
    const passo = minutos[1] - minutos[0];
    quando = horas.length === 24
      ? `a cada ${passo} minutos`
      : `a cada ${passo} minutos, das ${dois(horas[0])}:${dois(minutos[0])} às ${dois(horas[horas.length - 1])}:${dois(minutos[minutos.length - 1])}`;
  } else if (minutos.length === 1 && horas.length > 1) {
    quando = `às ${horas.map((h) => `${dois(h)}:${dois(minutos[0])}`).join(", ")}`;
  } else {
    quando = `nos minutos ${minutos.join(",")} das horas ${horas.join(",")}`;
  }
  let dias = "todos os dias";
  if (c.diaSemanaRestrito && !c.diaMesRestrito) {
    const ds = listaOrdenada(c.diasSemana);
    dias = ds.length === 5 && ds[0] === 1 && ds[4] === 5
      ? "de segunda a sexta"
      : `aos ${ds.map((d) => NOMES_DIA[d]).join(", ")}`;
  } else if (c.diaMesRestrito && !c.diaSemanaRestrito) {
    dias = `no dia ${listaOrdenada(c.diasMes).join(", ")} do mês`;
  } else if (c.diaMesRestrito && c.diaSemanaRestrito) {
    dias = `no dia ${listaOrdenada(c.diasMes).join(", ")} do mês ou aos ${listaOrdenada(c.diasSemana).map((d) => NOMES_DIA[d]).join(", ")}`;
  }
  const meses = c.meses.size === 12 ? "" :
    ` em ${listaOrdenada(c.meses).map((m) => NOMES_MES[m - 1]).join(", ")}`;
  return `${quando}, ${dias}${meses}`;
}

export interface Tarefa {
  nome: string;
  cron: string;
  comando: string;
}

export interface Conflito {
  instante: string;
  tarefas: string[];
}

/** Minutos em que duas ou mais tarefas disparam juntas na janela. */
export function detectarConflitos(tarefas: Tarefa[], inicio: Date, dias: number): Conflito[] {
  const fim = new Date(inicio.getTime() + dias * 24 * 60 * 60 * 1000);
  const porMinuto = new Map<string, string[]>();
  for (const t of tarefas) {
    for (const oc of ocorrenciasNaJanela(t.cron, inicio, fim)) {
      const chave = oc.toISOString();
      const lista = porMinuto.get(chave) ?? [];
      lista.push(t.nome);
      porMinuto.set(chave, lista);
    }
  }
  return [...porMinuto.entries()]
    .filter(([, nomes]) => nomes.length > 1)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([instante, nomes]) => ({ instante, tarefas: nomes }));
}

/** Mascara segredos embutidos num comando (token=..., Bearer ..., senha=...). */
export function mascararComando(comando: string): string {
  const mascara = (s: string) => (s.length <= 4 ? "••••" : "••••" + s.slice(-4));
  return comando
    .replace(/((?:token|senha|password|secret|segredo|api[_-]?key)\s*=\s*)([^\s'"]+)/gi,
      (_m, prefixo: string, valorSegredo: string) => prefixo + mascara(valorSegredo))
    .replace(/(Bearer\s+)([^\s'"]+)/gi,
      (_m, prefixo: string, valorSegredo: string) => prefixo + mascara(valorSegredo));
}

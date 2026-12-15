import { rodarDemo } from "./demo.ts";

/** SVG determinístico: execuções simuladas por tarefa em 7 dias. */
export function gerarGraficoSVG(): string {
  const r = rodarDemo();
  const max = Math.max(...r.tarefas.map((t) => t.execucoes7Dias));
  const baseY = 380;
  const escala = 260 / max;
  const cores = ["#8a5a2b", "#b9822e", "#5d7a52", "#7a4a6b", "#3f6b7a"];
  const linhas: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="820" height="460" viewBox="0 0 820 460">`,
    `<rect width="820" height="460" fill="#efe6d0"/>`,
    `<text x="40" y="48" font-family="Georgia,serif" font-size="26" fill="#3a2a16">ARA 605 Agendador Universal — execuções em 7 dias</text>`,
    `<text x="40" y="76" font-family="Georgia,serif" font-size="15" fill="#6b543a">Simulação offline a partir de ${r.base}; total ${r.totalExecucoes7Dias}, conflitos ${r.conflitos7Dias}</text>`,
  ];
  r.tarefas.forEach((t, i) => {
    const alt = Math.round(t.execucoes7Dias * escala);
    const x = 70 + i * 150;
    linhas.push(`<rect x="${x}" y="${baseY - alt}" width="86" height="${alt}" fill="${cores[i % cores.length]}"/>`);
    linhas.push(`<text x="${x + 43}" y="${baseY - alt - 10}" text-anchor="middle" font-family="Georgia,serif" font-size="18" fill="#3a2a16">${t.execucoes7Dias}</text>`);
    const palavras = t.nome.split(" ");
    const meio = Math.ceil(palavras.length / 2);
    linhas.push(`<text x="${x + 43}" y="${baseY + 26}" text-anchor="middle" font-family="Georgia,serif" font-size="15" fill="#3a2a16">${palavras.slice(0, meio).join(" ")}</text>`);
    linhas.push(`<text x="${x + 43}" y="${baseY + 46}" text-anchor="middle" font-family="Georgia,serif" font-size="15" fill="#3a2a16">${palavras.slice(meio).join(" ")}</text>`);
  });
  linhas.push(`<line x1="40" y1="${baseY}" x2="780" y2="${baseY}" stroke="#8a6a3f" stroke-width="2"/>`);
  linhas.push("</svg>");
  return linhas.join("\n") + "\n";
}

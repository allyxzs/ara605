# Changelog

## 1.0.0 — 2026-12-15

- Primeira versão: parser cron de 5 campos (listas, faixas, passos, nomes de
  mês/dia em inglês e português, regra clássica dia-do-mês OU dia-da-semana),
  próximas ocorrências, descrição em pt-BR e detecção de conflitos.
- Demo offline determinística com 5 tarefas e base fixa em 2026-12-15;
  simulação de 7 dias sem executar comando algum e com segredos mascarados.
- Torre do relógio em `127.0.0.1:6050` com consulta interativa de cron,
  gráfico SVG determinístico e testes do núcleo, da CLI e do servidor.
- Execução real apenas com `ara605 executar -- <comando>` indicado pelo usuário.

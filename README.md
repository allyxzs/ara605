# ARA 605 — Agendador Universal

![Demonstração da torre do relógio](assets/demo.gif)

<img src="assets/logo.svg" width="96" alt="Logo do ARA 605: torre do relógio">

**A torre do relógio das suas tarefas: programe em cron, veja as próximas badaladas e os conflitos — antes de qualquer coisa rodar.**

O Agendador Universal entende expressões cron de 5 campos, calcula as próximas
ocorrências, descreve cada tarefa em português, simula uma semana inteira de
execuções e aponta os horários em que duas tarefas batem de frente. Roda
localmente, em TypeScript com zero dependências (só o Node 22+), sem nuvem e
sem executar nada por conta própria.

## O que ele faz

- **Parser cron completo**: listas (`10,15`), faixas (`8-18`), passos
  (`*/30`), nomes de mês e dia da semana em inglês e português (`JAN`, `SEG`),
  domingo como `0` ou `7` e a regra clássica do cron — com dia-do-mês e
  dia-da-semana restritos ao mesmo tempo, basta um dos dois casar.
- **Próximas ocorrências** a partir de qualquer instante-base, com validação
  que explica o erro (`faixa fora do limite em hora: "25"`).
- **Descrição em pt-BR**: `*/30 8-18 * * 1-5` vira “a cada 30 minutos, das
  08:00 às 18:30, de segunda a sexta”.
- **Simulação de 7 dias** com contagem de execuções por tarefa e **detecção
  de conflitos** (minutos em que duas ou mais tarefas disparam juntas).
- **Segredos mascarados**: `token=...`, `senha=...` e `Bearer ...` em comandos
  aparecem como `••••3a9c` em toda saída.
- **Execução só sob ordem sua**: demo e simulação não executam comando algum.
  Para rodar algo agora, você indica explicitamente com
  `ara605 executar -- <comando>`.

## Demonstração (offline e determinística)

Base fixa: terça-feira, 2026-12-15 00:00 UTC; janela de 7 dias.

```console
$ ./bin/ara605 demo
ARA 605 Agendador Universal — demonstração offline (simulação, nada é executado)
Base fixa: 2026-12-15T00:00:00.000Z (terça-feira) · janela de 7 dias

Backup das fotos  [0 2 * * *]  às 02:00, todos os dias
  próximas: 2026-12-15T02:00:00.000Z  2026-12-16T02:00:00.000Z  2026-12-17T02:00:00.000Z
  execuções em 7 dias: 7

Relatório da manhã  [0 9 * * 1-5]  às 09:00, de segunda a sexta
  execuções em 7 dias: 5

Limpeza semanal  [30 3 * * 0]  às 03:30, aos domingos
  próximas: 2026-12-20T03:30:00.000Z  ...
  execuções em 7 dias: 1

Sincronizar notas  [*/30 8-18 * * 1-5]  a cada 30 minutos, das 08:00 às 18:30, de segunda a sexta
  execuções em 7 dias: 110

Lembrete de água  [0 10,15 * * *]  às 10:00, 15:00, todos os dias
  execuções em 7 dias: 14

Total: 137 execuções simuladas em 7 dias; 15 conflito(s) de horário.
  conflito 2026-12-15T09:00:00.000Z: Relatório da manhã + Sincronizar notas
  conflito 2026-12-15T10:00:00.000Z: Sincronizar notas + Lembrete de água
```

São 137 execuções simuladas na semana (a sincronização de notas domina, com
110) e 15 conflitos: o relatório das 09:00 e os lembretes das 10:00/15:00
caem sempre num minuto em que as notas também sincronizam, de segunda a sexta.

![Torre do relógio com a pauta de tarefas](assets/print.png)

![Gráfico de execuções por tarefa em 7 dias](assets/grafico.svg)

## Como rodar

Requer Node 22.18+ (type stripping nativo, sem build e sem dependências).

```bash
./bin/ara605 demo                                  # simulação offline
./bin/ara605 serve                                 # torre em http://127.0.0.1:6050
./bin/ara605 proxima "0 9 * * 1-5"                 # próximas 5 ocorrências
./bin/ara605 proxima "30 6 * * SEG" 2026-12-15T00:00:00Z 3
./bin/ara605 descrever "*/30 8-18 * * 1-5"
./bin/ara605 validar "0 25 * * *"                  # erro explicado, sem rodar nada
./bin/ara605 tarefas exemplo/tarefas.json          # simula suas tarefas e aponta conflitos
./bin/ara605 grafico assets/grafico.svg            # regenera o gráfico (determinístico)
./bin/ara605 executar -- echo "só roda porque você mandou"
```

O arquivo de tarefas é um JSON `[{nome, cron, comando}]` — veja
[`exemplo/tarefas.json`](exemplo/tarefas.json). Os horários são calculados em
UTC para a simulação ser idêntica em qualquer máquina; ajuste a base conforme
o seu fuso ao consultar.

## Interface web

`./bin/ara605 serve` sobe a torre do relógio em `127.0.0.1:6050` (só
localhost): mostrador com ponteiros, engrenagens girando e a pauta de tarefas
da demo pregada ao lado. O campo de consulta aceita qualquer expressão cron e
mostra a descrição e as próximas badaladas, movendo os ponteiros para a
primeira delas.

## API JSON

| Rota | Descrição |
|---|---|
| `GET /` | torre do relógio (HTML inline, sem CDN) |
| `GET /api/health` | `{"status":"ok","agente":"ara605","nome":"Agendador Universal","porta":6050}` |
| `GET /api/demo` | tarefas, próximas ocorrências, totais e conflitos da demo |
| `POST /api/proxima` | `{"cron":"30 6 * * 1-5","base":"...","quantidade":5}` → descrição + ocorrências |

## Testes

```bash
make test    # node --test tests/*.test.ts
make check   # testes + gráfico byte a byte + demo
```

Os testes cobrem o parser (passos, faixas, listas, nomes, domingo 0/7, regra
dia-do-mês OU dia-da-semana, erros de sintaxe), os totais determinísticos da
demo (137 execuções, 15 conflitos), o mascaramento de segredos, a CLI e o
servidor (`/api/health`, UI e `POST /api/proxima`).

## Privacidade

Local e privado por construção: o servidor escuta só em `127.0.0.1`, a demo e
os testes são 100% offline, nenhum comando é executado sem você indicar
explicitamente, e segredos em comandos nunca aparecem por inteiro.

## Licença

MIT — veja [LICENSE](LICENSE). Copyright (c) 2026 allyxzs.

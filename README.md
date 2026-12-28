# ExamCoach (ScoreDesk)

Treinador local de questões de múltipla escolha para praticar gestão de tempo, revisão em duas passadas e eliminação de alternativas. O projeto é estático: roda no navegador, não exige conta, servidor de aplicação ou instalação de dependências.

> O Radar, o gabarito gerado e os alertas de sequência são heurísticas didáticas. Eles não representam análise oficial da Cesgranrio nem preveem o gabarito de uma prova real. Confira sempre o edital do concurso para saber as regras de pontuação.

## Recursos

- Três modos: prova completa em duas passadas, reta final híbrida e raio-X de eliminação.
- Cronômetro configurável, navegação por questão e cartão-resposta filtrável.
- Marcação de certeza ou dúvida, eliminação de alternativas e preenchimento de pendências.
- Correção com diagnóstico por matéria, análise de chutes e histórico salvo no navegador.
- Importação de questões em texto OmniDesk ou JSON, além de arquivos `.txt`, `.md` e `.json`.
- Temas claros e escuros, layout responsivo e atalhos de teclado.

## Requisitos

- Navegador atualizado com JavaScript e `localStorage` habilitados.
- Não há dependências de runtime nem etapa de build.
- A fonte Fraunces/Inter é carregada do Google Fonts quando há conexão; sem rede, o navegador usa fontes alternativas.

## Começar

1. Baixe ou clone o repositório.
2. Abra `main.html` em um navegador moderno.
3. Na janela inicial, escolha **Começar a Treinar** e selecione modo, quantidade de questões e tempo.
4. Clique em **Nova Prova** para iniciar outro simulado.

Também é possível servir a pasta localmente, se preferir acessar por `localhost`:

```bash
python3 -m http.server 8000
```

Depois, abra `http://localhost:8000`.

## Modos de treino

### Prova Completa (2 Passadas)

As questões começam sem resposta. Na primeira passada, responda e classifique cada escolha como certeza ou dúvida. Ao avançar para a reta final, as certezas ficam travadas e as demais podem ser revistas antes da correção.

### Reta Final Direta (Híbrido)

O app simula uma porcentagem inicial de questões respondidas e permite treinar as pendências com eliminação e revisão do cartão. A porcentagem e a precisão dessas respostas iniciais são configuráveis.

### Raio-X de Eliminação

Pratique identificar alternativas para riscar, com 15 segundos por questão. O modo mede as eliminações sem afirmar que a questão foi resolvida.

## Controles

- Clique numa alternativa para marcar ou desmarcar a resposta.
- Ative **Eliminar** para riscar alternativas; também é possível clicar no botão de riscar ao lado da opção.
- Use os filtros do cartão para localizar pendências, certezas, sequências sinalizadas ou questões erradas após a correção.
- O Radar compara as respostas da sessão com a distribuição equilibrada usada pelo gerador. Use-o como exercício, não como motivo para trocar uma resposta fundamentada.
- Inicie o cronômetro pelo botão **Iniciar Prova**. Ele pode ser pausado e retomado.

### Atalhos

| Tecla | Ação |
| --- | --- |
| `A`–`E` ou `1`–`5` | Marcar/desmarcar uma alternativa |
| `Shift` + `A`–`E` | Eliminar/restaurar uma alternativa |
| `←` / `→` | Ir para a questão anterior/próxima |

Os atalhos não são acionados enquanto o foco está em campos de texto, seletores ou na área de importação.

## Importar questões

Abra **Importar Simulado**, escolha texto OmniDesk ou JSON e cole o conteúdo, ou carregue um arquivo `.txt`, `.md` ou `.json`. A importação fica salva neste navegador e as alternativas são embaralhadas durante a montagem da prova.

### Formato OmniDesk

Cada questão pode incluir metadados. Separe os blocos com `---`:

```text
[MATÉRIA: Raciocínio Lógico]
[INSTITUIÇÃO: Exemplo]
[ANO: 2025]
[BLOCO: básicos]
? Qual é o resultado de 2 + 2?
A) 3
B) 4
C) 5
D) 6
E) 7
= B
> Resolução: Some as duas parcelas.
---
```

São obrigatórios o enunciado, as cinco alternativas (`A` a `E`) e a resposta correta (`= Letra`). A resolução e os metadados são opcionais.

### Formato JSON

O arquivo deve conter um array de questões com `stem`, `correct` e pelo menos quatro itens em `distractors`:

```json
[
  {
    "subject": "Raciocínio Lógico",
    "block": "basic",
    "stem": "Qual é o resultado de 2 + 2?",
    "correct": "4",
    "distractors": ["1", "2", "3", "5"],
    "explanation": "Some as duas parcelas.",
    "institution": "Exemplo",
    "year": "2025"
  }
]
```

`block` aceita `basic` ou `specific`. Metadados adicionais como `category` e `collection` podem ser incluídos.

## Dados e privacidade

O app não envia questões, respostas ou estatísticas para um servidor. Simulado ativo, questões importadas, tema e histórico são armazenados no `localStorage` do navegador. Esses dados ficam disponíveis apenas no mesmo navegador e perfil; limpar os dados do site pode apagá-los.

- **Limpar Importadas** remove as questões importadas salvas no navegador.
- **Zerar** apaga o histórico de treino.
- Iniciar uma nova prova substitui a sessão em andamento salva localmente.

## Estrutura do projeto

```text
.
├── main.html             # Interface e pontos de entrada dos scripts
├── styles.css            # Temas, componentes e layout responsivo
└── js/
    ├── app.js            # Estado da sessão, interface, timers e eventos
    ├── engine.js         # Gabarito simulado, Radar e diagnóstico
    ├── procedural-gen.js # Questões numéricas geradas para completar provas
    └── questions-bank.js # Banco curado e importação de questões
```

## Limites conhecidos

- O banco curado é pequeno e voltado a demonstração; questões geradas podem não refletir o estilo ou o conteúdo do edital vigente.
- A distribuição de letras e os alertas de sequência são propriedades do modelo de treino implementado, não estatísticas validadas de provas anteriores.
- O app não consulta editais, não valida gabaritos oficiais e não aplica regras específicas de pontuação ou penalidade.
- Não há sincronização entre dispositivos, conta de usuário ou recuperação de dados após limpar o armazenamento do navegador.

## Desenvolvimento

Edite os arquivos HTML, CSS e JavaScript diretamente. Não há compilação ou instalação de pacotes. Para conferir mudanças, abra `main.html` ou execute um servidor estático local e teste os modos, importação, cronômetro, correção, atalhos e persistência.
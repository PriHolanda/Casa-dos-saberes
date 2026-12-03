# Casa dos Saberes — Frontend da Agenda e do Formulário de Reserva

Frontend da **Agenda Administrativa** e do **Formulário de Reserva** do sistema de agendamento da **Casa dos Saberes Cego Aderaldo (Quixadá-CE)**.

Nesta tela o administrador:

- visualiza a agenda dos espaços nas visões **semanal** e **diária**;
- **cadastra** eventos;
- **aprova** ou **nega** solicitações pendentes;
- **edita** ou **cancela** eventos aceitos.

> O dashboard administrativo e os fluxos de reserva e visita usam o FastAPI. A agenda pública permite escolher um espaço e turno para solicitar uma reserva. Veja a [documentação do formulário](docs/formulario-reservas.md).

## Sumário

1. [Tecnologias](#tecnologias)
2. [Estrutura de arquivos](#estrutura-de-arquivos)
3. [Como começar](#como-começar)
4. [Como as partes se conectam](#como-as-partes-se-conectam)
5. [Padrões do projeto](#padrões-do-projeto)
6. [Fluxo de trabalho com Git](#fluxo-de-trabalho-com-git)
7. [Divisão do trabalho e cronograma](#divisão-do-trabalho-e-cronograma)
8. [Integração com o WordPress](#integração-com-o-wordpress)
9. [Pendências e pontos em aberto](#pendências-e-pontos-em-aberto)
10. [Formulário de reserva](#formulário-de-reserva)

---

## Tecnologias

- **HTML, CSS e JavaScript puro** (sem frameworks e sem etapa de build)
- **FastAPI em Python** no repositório separado `AgendamentoCasaDosSaberes`; o navegador chama a API diretamente
- **VS Code** como editor, com a extensão **Live Server**
- **Git/GitHub** para versionamento

O site do projeto é feito em **WordPress** (tema Kadence + Elementor). O código puro foi escolhido por facilitar a integração depois.

---

## Estrutura de arquivos

Cada arquivo tem um dono (T1, T2 ou T3). **Cada pessoa edita só os seus arquivos**, o que evita conflitos no Git.

```
agenda-casa-saberes/
├── pages/
│   ├── admin/
│   │   └── agenda.html           agenda administrativa
│   ├── cliente/
│   │   ├── agenda-cliente.html   agenda do cliente
│   │   ├── reservas.html         formulário de reserva
│   │   ├── detalhes-reserva.html
│   │   └── confirmacao-reserva.html
│   ├── visita-mediada/
│   │   ├── cliente/              agenda, horários, formulário e confirmação
│   │   └── admin/                agenda e editores de visita mediada
│   ├── login.html                autenticação compartilhada
│   └── componentes.html          catálogo compartilhado
├── css/
│   ├── admin/                    estilos da tela administrativa
│   ├── cliente/                  estilos das telas do cliente
│   ├── visita-mediada/           estilos específicos do fluxo de visita mediada
│   ├── base.css                  estilos globais compartilhados
│   ├── componentes.css           componentes compartilhados
│   └── auth.css                  autenticação compartilhada
├── js/
│   ├── admin/                    scripts da tela administrativa
│   ├── cliente/                  scripts das telas do cliente
│   ├── visita-mediada/           scripts e modelo do fluxo de visita mediada
│   ├── config.js                 endereço público da API
│   ├── api.js                    sessão e requisições HTTP ao FastAPI
│   ├── auth.js                   autenticação compartilhada
│   └── agenda-modelo.js          funções de calendário compartilhadas
├── assets/                  logos, ícones e ilustrações exportados pelo design
├── .gitignore
└── README.md
```

### Imagens e ícones que o design precisa exportar (assets/)

| Onde aparece | Arquivo |
|---|---|
| Header | logo CSA e logo do Governo do Ceará |
| Faixa decorativa abaixo do header | padrão em imagem (repetido na horizontal) |
| Rodapé da sidebar | ilustração do músico com violão |
| Botão Agenda e seletor de data | ícone de calendário |
| Setas da data | seta esquerda e seta direita |
| Filtro "Status" e menu Admin | seta para baixo |
| Cards "Adicionar Evento" | ícone de mais |
| Cards de turno disponível | ícone de calendário pequeno |
| Badge do painel | ícone de check (Aceito) e de relógio (Pendente) |
| Arquivo anexado | ícone de download |
---

## Como começar

### O que instalar

| Ferramenta | Para quê |
|---|---|
| [VS Code](https://code.visualstudio.com) | Editor de código |
| [Git](https://git-scm.com) | Versionamento |
| Extensão **Live Server** (no VS Code) | Abre a página no navegador e atualiza sozinha |
| Extensão **Prettier** (opcional) | Mantém o código padronizado |
| Conta no [GitHub](https://github.com) | Hospedar o repositório |

### Passo a passo

1. Clone o repositório e entre na pasta:

   ```bash
   git clone <link-do-repositorio>
   cd agenda-casa-saberes
   ```

2. Abra a pasta no VS Code.
3. Para trabalhar somente no visual, abra `pages/componentes.html` com Live Server. Para login e agenda reais, siga [Iniciar o sistema integrado](#iniciar-o-sistema-integrado).
4. No sistema integrado, entre ou crie uma conta; a agenda carrega os eventos do FastAPI.
5. Crie sua branch antes de começar a trabalhar (veja [Fluxo de trabalho com Git](#fluxo-de-trabalho-com-git)).

Não é preciso instalar o WordPress para desenvolver.

### Iniciar o sistema integrado

Inicie o Keycloak e o FastAPI no repositório do backend. Em seguida, execute aqui:

```bash
./scripts/iniciar.sh
```

Abra http://127.0.0.1:3000/ para entrar ou criar uma conta. O Dashboard Administrativo reúne os agendamentos, e a tela Solicitações de Pauta permite gerenciar os eventos. As duas telas usam a API por padrão. Para abrir uma demonstração local, acrescente `?demo=1` à URL.

Veja o [passo a passo dos serviços](scripts/README.md) e os [contratos e ajustes necessários no backend](docs/integracao-backend.md). Para executar os testes com Node.js, use `./scripts/testar.sh`.

---

## Como as partes se conectam

Não há rotas nem `import`. `pages/admin/agenda.html` é o "palco" da tela administrativa: ele carrega todos os arquivos com `<link>` e `<script>`, e todos os scripts rodam na **mesma página**, enxergando as mesmas funções e a mesma lista `eventos`.

```
┌──────────────────────────────────────────────────────────────┐
│ HEADER (T1)                                                  │
├────────┬─────────────────────────────────────┬───────────────┤
│        │ BARRA DE CONTROLE (T1)              │               │
│SIDEBAR │ Diária/Semanal | data | filtro      │  PAINEL       │
│ (T1)   ├─────────────────────────────────────┤  LATERAL      │
│        │ #csa-agenda (T2)                    │  #csa-painel  │
│        │ grade com os cards                  │  (T3)         │
└────────┴─────────────────────────────────────┴───────────────┘
```

As partes se comunicam por **eventos do navegador**: uma parte avisa, a outra escuta.

| Evento | Quem dispara | Quem escuta | Dados (`detail`) |
|---|---|---|---|
| `csa:mudar-visao` | barra-controle.js (T1) | agenda.js (T2) | `{ visao: "diaria" \| "semanal" }` |
| `csa:mudar-data` | barra-controle.js (T1) | agenda.js (T2) | `{ direcao: -1 \| 1 }` |
| `csa:mudar-filtro` | barra-controle.js (T1) | agenda.js (T2) | `{ status: "todos" \| "aceito" \| "pendente" }` |
| `csa:abrir-detalhes` | agenda.js (T2) | paineis.js (T3) | `{ id }` |
| `csa:abrir-cadastro` | agenda.js (T2) | paineis.js (T3) | `{ data, turno }` |
| `csa:evento-atualizado` | paineis.js (T3) | agenda.js (T2) | `{ id }` |

Exemplo do fluxo ao aprovar uma solicitação:

1. O admin clica no card → a T2 dispara `csa:abrir-detalhes`.
2. A T3 escuta, busca o evento em `eventos` e abre o painel.
3. O admin clica em **Aprovar** → a T3 muda o status e dispara `csa:evento-atualizado`.
4. A T2 escuta e redesenha a grade: o card passa de pendente para aceito.

Os scripts compartilham o mesmo espaço, então **dê nomes específicos às suas funções** (`agendaDesenhar`, `painelAbrir`, `barra...`) para não sobrescrever as do colega.

---

## Padrões do projeto

1. **Prefixo `csa-` em todas as classes CSS** (ex.: `csa-botao`, `csa-card`), para evitar conflito com o tema Kadence e o Elementor do site.
2. **Nada de cor, fonte ou espaçamento escrito direto nos componentes.** Tudo vem das variáveis de `css/variaveis.css`:

   ```css
   .csa-botao--verde { background: var(--csa-verde); }
   ```

3. **Componentes reutilizáveis.** Funções que recebem os dados por parâmetro e devolvem o HTML, sem textos fixos dentro.
4. **Dados da agenda.** A tela administrativa usa `js/admin/dados-api.js` para consultar o FastAPI e adaptar os schemas aos componentes. `js/admin/dados-exemplo.js` fica como fixture histórica dos testes do calendário.
5. **Escapar textos vindos de dados.** Use `csaEscapar()` ao colocar qualquer texto dentro de `innerHTML`.
6. **Conteúdo separado do container nos painéis.** No desktop, os painéis são laterais; no mobile viram pop-ups. Por isso o conteúdo é montado por funções (`painelConteudo...`) independentes do container (`#csa-painel`).
7. **Seguir o design fielmente.** Se algo estiver inconsistente, anote na tarefa e pergunte ao design, sem inventar.

---

## Fluxo de trabalho com Git

- Cada pessoa trabalha em **uma branch própria**:

  | Tarefa | Branch |
  |---|---|
  | 1. Fundação | `front/fundacao` |
  | 2. Agenda | `front/agenda` |
  | 3. Painéis laterais | `front/paineis` |

- Criar a branch: `git checkout -b front/agenda`
- Salvar e enviar:

  ```bash
  git add .
  git commit -m "Descreve o que foi feito"
  git push -u origin front/agenda
  ```

- Ao terminar, abra um **Pull Request** para a `main` e peça revisão de outra pessoa do front. **Ninguém junta o próprio PR sem revisão.**
- Não envie direto para a `main`.
- Mantenha sua branch atualizada: `git pull origin main`.

---

## Divisão do trabalho e cronograma

| # | Tarefa | Arquivos | O que inclui |
|---|---|---|---|
| 1 | **Fundação** | `pages/admin/agenda.html`, `css/base.css`, `css/admin/layout.css`, `css/componentes.css`, `js/admin/barra-controle.js` | Guia de estilos, componentes base, layout (header, sidebar), barra de controle e legenda |
| 2 | **Agenda** | `css/admin/agenda.css`, `js/admin/agenda.js` | Grade semanal, grade diária, card de evento (variantes por espaço, compacto e grande), card de turno disponível |
| 3 | **Painéis laterais** | `css/admin/paineis.css`, `js/admin/paineis.js` | Cadastrar Evento, Detalhes do Evento (Aceito) e Detalhes da Solicitação (Pendente) |

O repositório já contém um **esqueleto funcional** de todas as partes. A tarefa de cada pessoa é refinar a sua parte até ficar igual ao design.

**Entrega final: 13/10/2026** (12/10 é feriado, então a meta é fechar tudo até 11/10).

| Tarefa | Meta |
|---|---|
| 1. Fundação | componentes base até 08/10; completa até 10/10 |
| 2. Agenda | 11/10 |
| 3. Painéis laterais | 11/10 |
| Fechamento: revisão cruzada, merge e teste do fluxo completo | 11/10 a 13/10 |

---

## Integração com o WordPress

> Esta parte ainda será confirmada com o tech lead e com o responsável pelo site.

O site é de outro desenvolvedor, hospedado na Hostinger, e o plano é gratuito (sem ambiente de teste). A proposta é **não mexer no site publicado** durante o desenvolvimento:

1. **Desenvolver** no VS Code, neste repositório.
2. **Testar dentro do WordPress** com o [LocalWP](https://localwp.com), instalado no computador. Uma cópia do site é exportada com o plugin *All-in-One WP Migration* (já instalado no site) e importada no LocalWP. Exige autorização do responsável pelo site. O arquivo exportado contém o banco de dados completo, então **não deve ser compartilhado em grupos públicos nem enviado ao Git** (o `.gitignore` já ignora `*.wpress`).
3. **Entregar** como um **plugin do WordPress com shortcode** (ex.: `[agenda_admin]`), que o responsável pelo site coloca numa página.

---

## Pendências e pontos em aberto

- [ ] Confirmar com o tech lead o fluxo de integração (LocalWP + plugin com shortcode).
- [ ] Definir **onde o back em Python vai rodar em produção** e o domínio HTTPS da API (a integração local já usa FastAPI diretamente).
- [ ] Definir o **login do administrador**: usuário do WordPress ou sistema próprio do back.
- [ ] Design: exportar logos, ícones, ilustração e faixa decorativa; informar as fontes e os valores exatos de cor.
- [ ] Design: corrigir inconsistências entre as telas. Cadastrar Evento não tem celular, classificação indicativa nem anexo e usa "Responsável" onde os detalhes usam "Solicitante"; alguns cards têm horários incoerentes; as datas da semana no mockup (Sex e Sáb) repetem 24/09 e 25/09; o título da semana diz "21 a 27" mas não há coluna de domingo.
- [ ] Combinar com o responsável pelo site o aviso sobre o plugin *PRO Elements* (não é o Elementor Pro oficial).
- [x] Ligar login, cadastro, consulta, criação, edição, aprovação e exclusão à API do backend.

---

## Formulário de reserva

Execute `./scripts/iniciar-reservas.sh` e abra **http://127.0.0.1:3001/pages/cliente/reservas.html**, ou use Live Server em `pages/cliente/reservas.html`. Essa prévia funciona sem backend e sem login. Encerre com `Ctrl+C`.

O formulário reproduz a tela do Figma com 13 perguntas independentes, dados separados dos componentes, placeholders nas perguntas abertas, opções de escolha, PDF ou link e termos de aceite. A fonte e os recursos visuais ficam em `assets/reservas/`.

A mesma página apresenta automaticamente a versão mobile do Figma em telas de até 760 px e em dispositivos de toque sem hover, inclusive na horizontal. Perguntas e respostas são compartilhadas entre as apresentações; girar o celular ou redimensionar a janela preserva os dados preenchidos.

Para adicionar, editar, remover ou reordenar perguntas, altere a definição em `js/cliente/reservas-dados.js`. Cada pergunta tem ID estável, título, descrição e corpo. O botão valida as respostas e abre a revisão. Para enviar ao FastAPI, comece pela agenda pública escolhendo um espaço, uma data e um turno. A solicitação entra como pendente após a confirmação.

O envio integrado aceita PDF, link ou ambos. A agenda consulta a disponibilidade por espaço e data, e a revisão confirma que o horário ainda está livre antes de enviar. Consulte [Formulário de reserva: componentes e integração](docs/formulario-reservas.md) para o schema, os IDs, as regras de validação e o payload.

---

## Equipe

Projeto desenvolvido pela equipe do Projeto Social Casa dos Saberes (UFC Quixadá). Front-end: 3 pessoas. Design e back-end: outras equipes do projeto.

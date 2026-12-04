(() => {
  const parametros = new URLSearchParams(location.search);
  const demonstracao = csaVisitasModelo.demonstracao;
  const mobile = matchMedia('(max-width: 768px)');
  const dataCompleta = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  const diaSemana = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' });
  const diaMes = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' });
  const botoesVisao = document.querySelectorAll('[data-visao]');
  const filtro = document.getElementById('csa-visitas-filtro');
  const periodo = document.getElementById('csa-visitas-periodo');
  const grade = document.getElementById('csa-agenda');
  const mensagem = document.getElementById('csa-visitas-mensagem');
  const dialogo = document.getElementById('csa-visita-detalhe');
  const titulo = document.getElementById('csa-visita-detalhe-titulo');
  const quadros = document.getElementById('csa-visita-detalhe-dados');
  const aviso = document.getElementById('csa-visita-detalhe-aviso');
  const acoes = dialogo.querySelectorAll('[data-acao]');
  const faixaAcoes = dialogo.querySelector('.csa-visita-detalhe__acoes');
  const formHorario = document.getElementById('csa-visita-horario-form');
  const fechar = dialogo.querySelector('.csa-visita-detalhe__fechar');
  const mudancas = {
    aprovar: { status: 'aprovada', confirmacao: 'Aprovar esta visita?' },
    negar: { status: 'negada', confirmacao: 'Negar esta solicitação de visita?' },
    cancelar: { status: 'cancelada', confirmacao: 'Cancelar esta visita e liberar o horário?' }
  };
  const turnos = ['Manhã', 'Tarde'];
  const hoje = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Fortaleza', dateStyle: 'short' }).format(new Date());
  const solicitada = parametros.get('dia');
  const diaInicial = csaVisitasModelo.dataCivil(`${solicitada}T12:00:00`) ? solicitada : demonstracao ? '2026-09-21' : hoje;
  let data = new Date(`${diaInicial}T12:00:00`);
  let visao = mobile.matches ? 'diaria' : 'semanal';
  let visaoEscolhida = false;
  let visitas;
  let ativa;
  let gatilho;
  let atualizando = false;

  function elemento(tag, classe, texto) {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto) el.textContent = texto;
    return el;
  }

  function somarDias(base, quantidade) {
    const dia = new Date(base);
    dia.setDate(dia.getDate() + quantidade);
    return dia;
  }

  function diasDoPeriodo() {
    if (visao === 'diaria') return [data];
    const segunda = somarDias(data, -((data.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, indice) => somarDias(segunda, indice));
  }

  function dataISO(dia) {
    return `${dia.getFullYear()}-${String(dia.getMonth() + 1).padStart(2, '0')}-${String(dia.getDate()).padStart(2, '0')}`;
  }

  function hora(iso) {
    return typeof iso === 'string' ? iso.slice(11, 16) : '';
  }

  function dadosDemonstrativos() {
    const base = {
      status: 'aprovada', nome_responsavel: 'Rafael Santos Silva', telefone: '85 99162-6347',
      email: 'rafaelsantossilva1203@gmail.com', instituicao: 'Universidade Federal do Ceará',
      formacao: 'Mestrado em Ciências da Computação', disciplina: 'PAA',
      endereco: 'Rua da balada, 129, Centro, Quixadá', natureza: 'Federal', escolaridade: 'Ensino superior',
      curso: 'Sistemas de Informação, Terceiro semestre', local: 'Sala expositiva - Exposição X',
      quantidade_pessoas: 15, faixa_etaria: '18 a 22 Anos', grupo: 'Adultos',
      acessibilidade: 'Pessoa com deficiência visual e baixa visão', quantidade_pcd: '1 Pessoa',
      trabalho: 'Não', primeira_visita: 'Sim', objetivo: 'Conhecer', preparacao: 'Não'
    };
    const itens = [];
    for (let dia = 21; dia <= 26; dia++) {
      [0, 0, 0, 1, 1, 1].slice(dia === 26 ? 3 : 0, dia === 21 ? 5 : 6).forEach((turno, indice) => {
        itens.push({
          ...base,
          id: itens.length + 1,
          status: dia === 22 && indice === 0 ? 'pendente' : base.status,
          turno,
          data_inicio: `2026-09-${dia}T${turno ? '14' : '08'}:00:00`,
          data_fim: `2026-09-${dia}T${turno ? '15' : '09'}:00:00`
        });
      });
    }
    return itens;
  }

  function visitasDoTurno(dia, turno, aplicarFiltro = true) {
    const chave = dataISO(dia);
    return visitas.filter(visita => {
      const inicio = visita.data_inicio;
      const comeco = `${chave}T${turno === 0 ? '00' : '12'}:00:00`;
      const fim = `${chave}T${turno === 0 ? '12' : '23'}:${turno === 0 ? '00:00' : '59:59'}`;
      const estado = csaVisitasModelo.status(visita.status).valor;
      return inicio < fim && visita.data_fim > comeco && (!aplicarFiltro || filtro.value === 'todos' || estado === (filtro.value === 'aprovada' ? 'aceito' : filtro.value));
    });
  }

  function cartao(visita) {
    const estado = csaVisitasModelo.status(visita.status);
    const pendente = estado.valor === 'pendente';
    const botao = elemento('button', 'csa-visitas-card csa-event-card');
    botao.type = 'button';
    botao.dataset.visitaId = visita.id;
    const status = elemento('span', `csa-visitas-card__status csa-event-card__status--${estado.valor}${pendente ? ' csa-visitas-card__status--pendente' : ''}`);
    const indicador = elemento('span', `csa-visitas-indicador csa-visitas-indicador--${estado.valor}`);
    indicador.setAttribute('aria-hidden', 'true');
    status.append(indicador, estado.rotulo);
    const horario = elemento('time', '', `${hora(visita.data_inicio)} às ${hora(visita.data_fim)}`);
    horario.dateTime = visita.data_inicio;
    botao.append(elemento('span', 'csa-visitas-card__categoria', 'Visita Mediada'), elemento('strong', '', visita.instituicao || visita.nome_responsavel || 'Responsável não informado'), horario, status);
    return botao;
  }

  function renderizarAgenda(dias) {
    const tabela = elemento('table', `csa-grid${visao === 'diaria' ? ' csa-grid--diaria' : ''}`);
    const domingo = visao === 'semanal' ? dias.find(dia => dia.getDay() === 0) : undefined;
    const domingoSemVisitas = domingo && turnos.every((_, indice) => !visitasDoTurno(domingo, indice, false).length);
    tabela.append(elemento('caption', 'csa-grid__caption', `Agenda ${visao === 'diaria' ? 'diária' : 'semanal'} de visitas por dia e turno`));
    const cabecalho = tabela.createTHead().insertRow();
    const turno = elemento('th');
    turno.scope = 'col';
    turno.append(elemento('span', 'csa-grid__caption', 'Turno'));
    cabecalho.append(turno);
    dias.forEach(dia => {
      const coluna = elemento('th');
      coluna.scope = 'col';
      if (domingoSemVisitas && dia === domingo) coluna.classList.add('csa-visitas-dia-sem-registros');
      const nomeDia = diaSemana.format(dia).replace('.', '');
      coluna.append(elemento('strong', '', nomeDia[0].toUpperCase() + nomeDia.slice(1)), elemento('span', '', diaMes.format(dia)));
      cabecalho.append(coluna);
    });
    const corpo = tabela.createTBody();
    turnos.forEach((turno, indice) => {
      const linha = corpo.insertRow();
      linha.dataset.turno = indice === 0 ? 'manha' : 'tarde';
      const rotulo = elemento('th', '', turno);
      rotulo.scope = 'row';
      linha.append(rotulo);
      dias.forEach(dia => {
        const celula = linha.insertCell();
        celula.className = 'csa-grid__celula';
        if (domingoSemVisitas && dia === domingo) celula.classList.add('csa-visitas-dia-sem-registros');
        const conteudo = elemento('div', 'csa-grid__conteudo');
        conteudo.dataset.turno = linha.dataset.turno;
        const referencia = elemento('span');
        referencia.dataset.data = dataISO(dia);
        referencia.hidden = true;
        const itens = visitasDoTurno(dia, indice);
        conteudo.append(...itens.map(cartao), referencia);
        if (visao === 'diaria' && !itens.length) conteudo.prepend(elemento('p', 'csa-vazio-turno', 'Nenhum registro neste turno.'));
        celula.append(conteudo);
      });
    });
    return tabela;
  }

  function atualizar() {
    const dias = diasDoPeriodo();
    const inicio = dias[0];
    const fim = dias[dias.length - 1];
    const formato = dataCompleta.format(fim).replace(/ de (\p{L})/u, (_, letra) => ` de ${letra.toUpperCase()}`);
    periodo.textContent = visao === 'diaria' ? formato : `${inicio.getMonth() === fim.getMonth() ? inicio.getDate() : diaMes.format(inicio)} a ${formato}`;
    botoesVisao.forEach(botao => botao.setAttribute('aria-pressed', String(botao.dataset.visao === visao)));
    document.getElementById('csa-visitas-filtro-texto').textContent = filtro.selectedOptions[0].textContent;
    if (!visitas) return;
    grade.replaceChildren(renderizarAgenda(dias));
    document.getElementById('csa-visitas-grade').hidden = false;
  }

  function quadro(nome, grupos) {
    const secao = elemento('section', 'csa-visita-detalhe__quadro');
    secao.append(elemento('h3', '', nome));
    const colunas = elemento('div', 'csa-visita-detalhe__colunas');
    grupos.forEach(grupo => {
      const lista = elemento('dl');
      grupo.forEach(([rotulo, valor]) => {
        if (valor === undefined || valor === null || valor === '') return;
        const par = elemento('div');
        par.append(elemento('dt', '', rotulo), elemento('dd', '', String(valor)));
        lista.append(par);
      });
      if (lista.childElementCount) colunas.append(lista);
    });
    if (colunas.childElementCount) secao.append(colunas);
    else secao.append(elemento('p', 'csa-visitas-vazio', 'Sem dados informados.'));
    return secao;
  }

  function abrirDetalhe(visita, botao) {
    ativa = visita;
    gatilho = botao;
    const estado = csaVisitasModelo.status(visita.status);
    const pendente = estado.valor === 'pendente';
    const editavel = pendente || estado.valor === 'aceito';
    quadros.hidden = faixaAcoes.hidden = false;
    formHorario.hidden = true;
    titulo.textContent = pendente ? 'Solicitação de visita mediada' : 'Detalhes da Visita Mediada';
    quadros.replaceChildren(
      quadro('Dados do responsável', [[
        ['Responsável pela visita', visita.nome_responsavel], ['Telefone', visita.telefone], ['E-mail', visita.email],
        ['Formação do responsável', visita.formacao], ['Disciplina que ministra', visita.disciplina]
      ]]),
      quadro('Sobre a instituição', [[
        ['Nome da instituição', visita.instituicao], ['Endereço da instituição', visita.endereco],
        ['Natureza da instituição', visita.natureza], ['Grau de escolaridade', visita.escolaridade], ['Curso e semestre', visita.curso]
      ]]),
      quadro('Sobre a visita', [
        [['Local solicitado', visita.local], ['Quantidade de pessoas', visita.quantidade_pessoas && `${visita.quantidade_pessoas} ${visita.quantidade_pessoas === 1 ? 'Pessoa' : 'Pessoas'}`],
          ['Faixa etária', visita.faixa_etaria], ['Grupo composto em sua maioria por:', visita.grupo], ['Objetivo da visita', visita.objetivo]],
        [['Pessoas com deficiência?', visita.acessibilidade], ['Número de pessoas com deficiência', visita.quantidade_pcd],
          ['O grupo trabalhou ou pretende trabalhar alguma questão referente a exposição em sala de aula?', visita.trabalho]],
        [['Primeira vez visitando a Casa de Saberes Cego Aderaldo?', visita.primeira_visita],
          ['Foi realizada alguma atividade de preparação para a visitação do equipamento?', visita.preparacao]],
        [['Observações', visita.observacoes]]
      ])
    );
    acoes.forEach(botaoAcao => {
      const acao = botaoAcao.dataset.acao;
      botaoAcao.hidden = acao === 'editar-horario' || acao === 'cancelar' ? !editavel : !pendente;
    });
    aviso.hidden = true;
    if (!dialogo.open) dialogo.showModal();
    dialogo.scrollTop = 0;
    quadros.scrollTop = 0;
  }

  botoesVisao.forEach(botao => botao.addEventListener('click', () => {
    visaoEscolhida = true;
    visao = botao.dataset.visao;
    atualizar();
  }));
  mobile.addEventListener('change', () => {
    if (visaoEscolhida) return;
    visao = mobile.matches ? 'diaria' : 'semanal';
    atualizar();
  });
  document.querySelectorAll('[data-direcao]').forEach(botao => botao.addEventListener('click', () => {
    data = somarDias(data, Number(botao.dataset.direcao) * (visao === 'diaria' ? 1 : 7));
    atualizar();
  }));
  filtro.addEventListener('change', atualizar);
  grade.addEventListener('click', evento => {
    const botao = evento.target.closest('[data-visita-id]');
    if (botao) {
      const visita = visitas.find(item => item.id === botao.dataset.visitaId);
      if (visita) abrirDetalhe(visita, botao);
    }
  });
  const exportar = document.getElementById('csa-visitas-exportar');
  csaExportarRelatorio.conectar(exportar, {
    periodo() {
      const dias = diasDoPeriodo();
      return [dataISO(dias[0]), dataISO(dias.at(-1))];
    },
    exportar(inicio, fim) {
      const selecionado = filtro.value;
      if (!demonstracao) {
        if (selecionado === 'desconhecido') {
          throw new Error('O relatório não aceita o filtro “Desconhecido”. Feche a janela e escolha outro status.');
        }
        const status = { aprovada: 'aceito', negada: 'negado', cancelada: 'cancelado' }[selecionado] || selecionado;
        return csaApi.exportarAgendamentos('visitas', inicio, fim, status);
      }
      const linhas = (visitas || []).flatMap(visita => {
        const dia = visita.data_inicio.slice(0, 10);
        const status = csaVisitasModelo.status(visita.status);
        if (dia < inicio || dia > fim || (selecionado !== 'todos' && status.valor !== (selecionado === 'aprovada' ? 'aceito' : selecionado))) {
          return [];
        }
        return [[
          csaExportarRelatorio.formatarData(dia),
          `${hora(visita.data_inicio)} às ${hora(visita.data_fim)}`,
          visita.instituicao || visita.nome_responsavel || 'Não informado',
          status.rotulo
        ]];
      });
      return csaExportarRelatorio.imprimirDemonstracao({
        titulo: 'Relatório de visitas mediadas', inicio, fim,
        colunas: ['Data', 'Horário', 'Instituição', 'Status'], linhas
      });
    }
  });
  fechar.addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('cancel', evento => {
    if (atualizando) evento.preventDefault();
  });
  dialogo.addEventListener('close', () => {
    const novoGatilho = [...grade.querySelectorAll('[data-visita-id]')].find(botao => botao.dataset.visitaId === String(ativa.id) && botao.getClientRects().length);
    (gatilho.isConnected ? gatilho : novoGatilho || botoesVisao[visao === 'diaria' ? 0 : 1]).focus();
  });
  async function atualizarVisita(texto, salvar) {
    atualizando = true;
    const controles = dialogo.querySelectorAll('input, button');
    controles.forEach(controle => { controle.disabled = true; });
    aviso.textContent = texto;
    aviso.hidden = false;
    try {
      await salvar();
      atualizar();
      dialogo.close();
    } catch (erro) {
      aviso.textContent = erro.message;
    } finally {
      controles.forEach(controle => { controle.disabled = false; });
      atualizando = false;
    }
  }
  acoes.forEach(botao => botao.addEventListener('click', () => {
    if (atualizando || botao.hidden) return;
    if (botao.dataset.acao === 'editar-horario') {
      formHorario.elements.dia.value = ativa.data_inicio.slice(0, 10);
      formHorario.elements.hora.value = hora(ativa.data_inicio);
      quadros.hidden = faixaAcoes.hidden = aviso.hidden = true;
      titulo.textContent = 'Alterar horário da visita';
      formHorario.hidden = false;
      formHorario.elements.dia.focus();
      return;
    }
    const { status, confirmacao } = mudancas[botao.dataset.acao];
    if (!demonstracao && !window.confirm(confirmacao)) return;
    atualizarVisita('Atualizando status da visita…', async () => {
      if (!demonstracao) {
        const registro = await csaApi.requisitar(`/visitas/${encodeURIComponent(ativa.id)}/status`, {
          metodo: 'PATCH', dados: { status }
        });
        if (String(registro?.id) !== ativa.id || registro.status !== status) {
          throw new Error('O servidor não confirmou o novo status da visita.');
        }
      }
      ativa.status = status;
    });
  }));
  formHorario.querySelector('[data-voltar-detalhe]').addEventListener('click', () => {
    abrirDetalhe(ativa, gatilho);
    faixaAcoes.querySelector('[data-acao="editar-horario"]').focus();
  });
  formHorario.addEventListener('submit', evento => {
    evento.preventDefault();
    if (atualizando) return;
    const dia = formHorario.elements.dia.value;
    const data_inicio = `${dia}T${formHorario.elements.hora.value}:00`;
    if (!csaVisitasModelo.dataCivil(data_inicio)) {
      aviso.textContent = 'Informe uma data e um horário válidos.';
      aviso.hidden = false;
      return;
    }
    const termino = new Date(`${data_inicio}Z`);
    termino.setUTCHours(termino.getUTCHours() + 1);
    const data_fim = termino.toISOString().slice(0, 19);
    atualizarVisita('Salvando o horário da visita…', async () => {
      if (!demonstracao) {
        const registro = csaVisitasModelo.normalizarVisita(await csaApi.requisitar(`/visitas/${encodeURIComponent(ativa.id)}/horario`, {
          metodo: 'PATCH', dados: { data_inicio, data_fim }
        }));
        if (registro.id !== ativa.id || registro.data_inicio !== data_inicio || registro.data_fim !== data_fim) {
          throw new Error('O servidor não confirmou o novo horário da visita.');
        }
      }
      Object.assign(ativa, { data_inicio, data_fim });
      visitas.sort((a, b) => a.data_inicio.localeCompare(b.data_inicio));
      data = new Date(`${dia}T12:00:00`);
    });
  });

  async function carregar() {
    atualizar();
    try {
      const dados = demonstracao ? dadosDemonstrativos() : (await csaApi.requisitar('/visitas/'))?.visitas;
      if (!Array.isArray(dados)) throw new Error('Não foi possível carregar as visitas.');
      const naturezas = { publica: 'Pública', privada: 'Privada', outra: 'Outra' };
      const registros = dados.map(csaVisitasModelo.normalizarVisita).map(visita => demonstracao ? visita : {
        ...visita,
        natureza: naturezas[visita.natureza_instituicao],
        escolaridade: visita.grau_escolaridade,
        curso: visita.curso_semestre,
        grupo: visita.composicao_grupo,
        acessibilidade: visita.possui_pcd ? visita.tipos_deficiencia || 'Sim' : 'Não'
      }).sort((a, b) => a.data_inicio.localeCompare(b.data_inicio));
      if (new Set(registros.map(visita => visita.id)).size !== registros.length) throw new Error('A resposta contém visitas duplicadas.');
      visitas = registros;
      mensagem.textContent = visitas.length ? '' : 'Nenhuma visita cadastrada.';
      mensagem.hidden = !mensagem.textContent;
      atualizar();
      const selecionada = visitas.find(visita => visita.id === parametros.get('visitaId'));
      const botao = selecionada && [...grade.querySelectorAll('[data-visita-id]')].find(item => item.dataset.visitaId === selecionada.id);
      if (botao) abrirDetalhe(selecionada, botao);
    } catch (erro) {
      mensagem.textContent = erro.message;
      mensagem.hidden = false;
    }
  }
  carregar();
})();

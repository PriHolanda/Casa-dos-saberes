// Rafael: abre e fecha os painéis e monta o conteúdo
const csaPainel = (() => {
  const somenteLeitura = document.body?.dataset?.somenteLeitura === 'true';
  const painel = document.getElementById('csa-painel');
  let ocupado = false;
  const escapar = valor => String(valor ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const mostrarValor = valor => valor ? escapar(valor) : 'Não informado';
  const espacos = csaDadosAgenda.espacos;
  const turnos = {
    manha: { nome: 'Manhã', inicio: '08:00', fim: '10:00', minimo: '00:00', maximo: '12:00' },
    tarde: { nome: 'Tarde', inicio: '14:00', fim: '16:00', minimo: '12:00', maximo: '18:00' },
    noite: { nome: 'Noite', inicio: '19:00', fim: '21:00', minimo: '18:00', maximo: '23:59' }
  };
  const campo = (rotulo, valor, largo = false) => `<div class="csa-painel__campo${largo ? ' csa-painel__campo--largo' : ''}"><span>${escapar(rotulo)}</span><p>${mostrarValor(valor)}</p></div>`;

  function abrir(conteudo, rotulo) {
    painel.innerHTML = conteudo;
    painel.hidden = false;
    painel.classList.add('csa-painel--aberto');
    painel.setAttribute('aria-label', rotulo);
    painel.querySelector('[data-fechar-painel]').focus();
  }

  function fechar() {
    if (ocupado) return;
    painel.hidden = true;
    painel.classList.remove('csa-painel--aberto');
    painel.replaceChildren();
  }

  function mostrarDetalhes(evento) {
    if (ocupado || !evento) return;
    painel.dataset.eventoId = evento.id;
    const status = csaAgendaModelo.definirStatus(evento.status);
    const data = evento.inicio.slice(0, 10);
    const { email, entidade, segmento, segmentos, pauta, pautas, periodicidade, link_complementar, arquivo_pdf_id } = evento.complemento || {};
    const proposta = [
      ['E-mail', email], ['Instituição, grupo ou coletivo', entidade], ['Segmento', segmentos?.join(', ') || segmento],
      ['Pauta', pautas?.join(', ') || pauta], ['Periodicidade', periodicidade],
      ['Data final da recorrência', csaAgendaModelo.lerDia(evento.fimRecorrencia) !== null && csaAgendaModelo.formatarDia(evento.fimRecorrencia)],
      ['Link da proposta', link_complementar, true]
    ].filter(([, valor]) => valor).map(([rotulo, valor, largo]) => campo(rotulo, valor, largo)).join('');
    const encerrado = ['negado', 'cancelado'].includes(evento.status);
    let avisoRecusa = 'Esta solicitação está sem e-mail cadastrado.';
    if (csaDadosAgenda.demonstracao) avisoRecusa = 'No modo demonstração, nenhum e-mail é enviado.';
    else if (email) avisoRecusa = `O motivo será enviado para ${email}.`;
    const acoes = somenteLeitura ? '' : evento.status === 'pendente' ? `<div class="csa-painel__acoes">
      <button type="button" class="csa-painel__botao csa-painel__botao--aprovar" data-acao="aprovar">Aprovar</button>
      <button type="button" class="csa-painel__botao csa-painel__botao--editar" data-acao="editar">Editar</button>
      <button type="button" class="csa-painel__botao csa-painel__botao--negar" data-acao="negar">Negar</button>
    </div>
    <form class="csa-painel__formulario" id="csa-form-recusa" hidden>
      <label>Motivo da recusa<textarea name="motivo_recusa" rows="4" maxlength="1000" required aria-describedby="csa-recusa-destino"></textarea></label>
      <p id="csa-recusa-destino">${escapar(avisoRecusa)}</p>
      <div class="csa-painel__acoes">
        <button type="button" class="csa-painel__botao csa-painel__botao--editar" data-acao="voltar-recusa">Voltar</button>
        <button type="submit" class="csa-painel__botao csa-painel__botao--negar">Confirmar recusa</button>
      </div>
    </form>` : `<div class="csa-painel__acoes">
      ${encerrado ? '' : '<button type="button" class="csa-painel__botao csa-painel__botao--editar" data-acao="editar">Editar evento</button>'}
      ${evento.status === 'aceito' ? '<button type="button" class="csa-painel__botao csa-painel__botao--negar" data-acao="cancelar">Cancelar evento</button>' : ''}
      <button type="button" class="csa-painel__botao csa-painel__botao--negar" data-acao="excluir">Deletar evento</button>
    </div>`;
    abrir(`<div class="csa-painel__cabecalho">
      <h2 id="csa-painel-titulo">${evento.status === 'pendente' ? 'Detalhes da Solicitação' : 'Detalhes do Evento'}</h2>
      <button type="button" data-fechar-painel aria-label="Fechar painel">×</button>
    </div>
    <span class="csa-painel__status csa-painel__status--${escapar(status.visual)}">${escapar(status.rotulo)}</span>
    <div class="csa-painel__dados csa-painel__dados--evento">
      ${campo('Nome do Evento', evento.nome, true)}
      ${campo('Solicitante', evento.solicitante)}
      ${campo('Celular', evento.celular)}
      ${campo('Espaço', espacos.find(espaco => espaco.id === evento.espacoId)?.nome, true)}
      <div class="csa-painel__metadados">${campo('Turno', Object.values(turnos).find(turno => evento.horarioInicio >= turno.minimo && evento.horarioInicio < turno.maximo)?.nome)}
      ${campo('Data', csaAgendaModelo.formatarDia(data))}
      ${campo('Horário', `${evento.horarioInicio} às ${evento.horarioTermino}`)}</div>
      ${campo('Público estimado', evento.publico)}
      ${campo('Classificação indicativa', evento.classificacao)}
      ${campo('Descrição', evento.descricao, true)}
      ${proposta}
      ${arquivo_pdf_id ? '<button type="button" class="csa-painel__botao csa-painel__botao--editar" data-baixar-proposta>Baixar proposta em PDF</button>' : ''}
    </div>${acoes}<p class="csa-painel__erro" role="alert" hidden></p>`, 'Detalhes do evento');
  }

  function mostrarCadastro(data, turnoId, evento = null) {
    if (somenteLeitura) return;
    const turno = turnos[turnoId];
    if (ocupado || !turno || (!evento && csaAgendaModelo.lerDia(data) === null)) return;
    if (evento) painel.dataset.eventoId = evento.id;
    else delete painel.dataset.eventoId;
    const valor = (nome, fallback = '') => escapar(evento?.[nome] ?? fallback);
    const dataEvento = evento?.inicio.slice(0, 10) || data;
    const horaInicio = evento?.horarioInicio || turno.inicio;
    const horaFim = evento?.horarioTermino || turno.fim;
    const turnoAnterior = Object.entries(turnos).find(([, opcoes]) => horaInicio >= opcoes.minimo && horaInicio < opcoes.maximo)?.[0] || turnoId;
    const limite = turnos[turnoAnterior];
    const opcoesEspacos = espacos.filter(espaco => !espaco.legado || espaco.id === evento?.espacoId);
    abrir(`<div class="csa-painel__cabecalho">
      <h2 id="csa-painel-titulo">${evento ? 'Alterar Evento' : 'Cadastrar Evento'}</h2>
      <button type="button" data-fechar-painel aria-label="Fechar painel">×</button>
    </div>
    ${evento ? '' : `<p class="csa-painel__data-turno"><i class="fa-regular fa-calendar" aria-hidden="true"></i>${escapar(csaAgendaModelo.formatarDia(data))} · ${escapar(turno.nome)}</p>`}
    <form class="csa-painel__formulario" id="csa-form-evento">
      ${evento ? '' : `<input type="hidden" name="data" value="${escapar(dataEvento)}">`}
      ${evento ? `<input type="hidden" name="status" value="${valor('status', 'pendente')}"><input type="hidden" name="celular" value="${valor('celular')}">` : ''}
      <div class="csa-painel__campos">
        ${evento ? `<label class="csa-painel__campo-largo">Data<input name="data" type="date" value="${escapar(dataEvento)}" required></label>` : ''}
        <label class="csa-painel__campo-largo">Nome do Evento<input name="nome" placeholder="Ex.: Apresentação Musical" value="${valor('nome')}" required minlength="3" maxlength="120"></label>
        <label>Espaço Disponível<select name="espacoId" required><option value="" ${evento ? '' : 'selected'} disabled>Selecione um espaço</option>${opcoesEspacos.map(espaco => `<option value="${escapar(espaco.id)}" ${evento?.espacoId === espaco.id ? 'selected' : ''}>${escapar(espaco.nome)}</option>`).join('')}</select></label>
        <label>Classificação Indicativa<select name="classificacao">${['Livre', '10 anos', '12 anos', '14 anos', '16 anos', '18 anos'].map(opcao => `<option ${valor('classificacao', 'Livre') === opcao ? 'selected' : ''}>${opcao}</option>`).join('')}</select></label>
        <label>Responsável<input name="solicitante" placeholder="Nome completo" value="${valor('solicitante')}" required maxlength="120"></label>
        <label>E-mail para notificações<input name="email" type="email" value="${escapar(evento?.complemento?.email || '')}" required maxlength="255"></label>
        <div class="csa-painel__horarios csa-painel__campo-largo">
          <label>Horário inicial<input name="inicio" type="time" min="${limite.minimo}" max="${limite.maximo}" value="${horaInicio}" required></label>
          <label>Horário final<input name="termino" type="time" min="${limite.minimo}" max="${limite.maximo}" value="${horaFim}" required></label>
          <label class="csa-painel__campo-publico">Público estimado<input name="publico" placeholder="100 pessoas" value="${valor('publico')}" maxlength="60"></label>
        </div>
        <label class="csa-painel__campo-largo">Descrição<textarea name="descricao" required minlength="10" rows="4" placeholder="Descreva o evento..." maxlength="1000">${valor('descricao')}</textarea></label>
      </div>
      <p class="csa-painel__erro" role="alert" hidden></p>
      <div class="csa-painel__acoes">
        <button class="csa-painel__botao csa-painel__botao--negar" type="button" data-fechar-painel>Cancelar</button>
        <button class="csa-painel__botao csa-painel__botao--aprovar" type="submit">${evento ? 'Salvar alterações' : 'Confirmar'}</button>
      </div>
    </form>`, 'Cadastrar evento');
  }

  document.addEventListener('csa:abrir-detalhes', e => mostrarDetalhes(csaDadosAgenda.buscarEvento(e.detail.id, e.detail.inicio)));
  document.addEventListener('csa:abrir-cadastro', e => mostrarCadastro(e.detail.data, e.detail.turno));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !painel.hidden) fechar();
  });
  function bloquear(valor) {
    ocupado = valor;
    painel.querySelectorAll('button, input, select, textarea').forEach(elemento => { elemento.disabled = valor; });
  }
  function mostrarErro(mensagem) {
    const elemento = painel.querySelector('[role="alert"]');
    elemento.textContent = mensagem;
    elemento.hidden = false;
  }
  function alternarRecusa(aberta) {
    const negar = painel.querySelector('[data-acao="negar"]');
    const formulario = painel.querySelector('#csa-form-recusa');
    negar.parentElement.hidden = aberta;
    formulario.hidden = !aberta;
    painel.querySelector('[role="alert"]').hidden = true;
    (aberta ? formulario.elements.motivo_recusa : negar).focus();
  }
  async function confirmarDecisao(acao, eventoId, motivoRecusa) {
    bloquear(true);
    painel.querySelector('[role="alert"]').hidden = true;
    try {
      if (acao !== 'excluir') {
        const status = { aprovar: 'aceito', negar: 'negado', cancelar: 'cancelado' }[acao];
        const evento = await csaDadosAgenda.atualizarStatus(eventoId, status, motivoRecusa);
        bloquear(false);
        mostrarDetalhes(evento);
      } else {
        await csaDadosAgenda.removerEvento(eventoId);
        bloquear(false);
        fechar();
      }
      document.dispatchEvent(new CustomEvent('csa:evento-atualizado', { detail: { id: eventoId } }));
    } catch (erro) { mostrarErro(erro.message); }
    finally { bloquear(false); }
  }
  painel.addEventListener('click', async e => {
    if (ocupado) return;
    if (e.target.closest('[data-fechar-painel]')) { fechar(); return; }
    const eventoId = painel.dataset.eventoId;
    if (e.target.closest('[data-baixar-proposta]')) {
      bloquear(true);
      painel.querySelector('[role="alert"]').hidden = true;
      try {
        await csaApi.baixarPdf(`/eventos/${encodeURIComponent(eventoId)}/proposta`, `proposta-evento-${eventoId}.pdf`);
      } catch (erro) {
        mostrarErro(erro.message);
      } finally {
        bloquear(false);
      }
      return;
    }
    if (somenteLeitura) return;
    const acao = e.target.closest('[data-acao]')?.dataset.acao;
    if (acao === 'editar') {
      const evento = csaDadosAgenda.buscarEvento(eventoId);
      if (evento) mostrarCadastro(evento.inicio.slice(0, 10), 'manha', evento);
      return;
    }
    if (acao === 'negar' || acao === 'voltar-recusa') {
      alternarRecusa(acao === 'negar');
      return;
    }
    const perguntas = {
      aprovar: 'Confirmar a aprovação deste evento?',
      cancelar: 'Cancelar este evento e liberar o horário?',
      excluir: 'Confirmar a exclusão deste evento?'
    };
    if (!Object.hasOwn(perguntas, acao)) return;
    if (!window.confirm(perguntas[acao])) return;
    await confirmarDecisao(acao, eventoId);
  });
  painel.addEventListener('submit', async e => {
    if (!['csa-form-evento', 'csa-form-recusa'].includes(e.target.id)) return;
    e.preventDefault();
    if (somenteLeitura || ocupado) return;
    if (e.target.id === 'csa-form-recusa') {
      const campoMotivo = e.target.elements.motivo_recusa;
      const motivo = campoMotivo.value.trim();
      if (!motivo || motivo.length > campoMotivo.maxLength) {
        mostrarErro('Informe o motivo da recusa em até 1.000 caracteres.');
        campoMotivo.focus();
        return;
      }
      await confirmarDecisao('negar', painel.dataset.eventoId, motivo);
      return;
    }
    const valores = Object.fromEntries(new FormData(e.target).entries());
    if (valores.termino <= valores.inicio) {
      mostrarErro('O horário de término precisa ser depois do horário de início.');
      return;
    }
    // Mantém o campo textual do protótipo, aceitando "100" ou "100 pessoas".
    const publico = valores.publico.trim();
    const quantidade = /^(\d+)(?:\s+pessoas?)?$/i.exec(publico);
    if (publico && (!quantidade || !Number.isSafeInteger(Number(quantidade[1])))) {
      mostrarErro('Informe o público como um número de pessoas, por exemplo: 100 pessoas.');
      return;
    }
    if (!window.confirm(`Confirmar o cadastro do evento “${valores.nome}”?`)) return;
    bloquear(true);
    try {
      const evento = await csaDadosAgenda.salvar({
        nome: valores.nome, solicitante: valores.solicitante, email: valores.email,
        espacoId: valores.espacoId,
        inicio: `${valores.data}T${valores.inicio}:00`,
        termino: `${valores.data}T${valores.termino}:00`,
        publico: quantidade ? quantidade[1] : '',
        classificacao: valores.classificacao, descricao: valores.descricao,
        status: valores.status || 'aceito', celular: valores.celular || ''
      }, painel.dataset.eventoId || undefined);
      document.dispatchEvent(new CustomEvent('csa:evento-atualizado', { detail: { id: evento.id } }));
      bloquear(false);
      mostrarDetalhes(evento);
    } catch (erro) { mostrarErro(erro.message); }
    finally { bloquear(false); }
  });
  function mostrarVisita(visita) {
    if ((!somenteLeitura && !csaDadosAgenda.demonstracao) || ocupado || !visita) return;
    delete painel.dataset.eventoId;
    const status = csaVisitasModelo.status(visita.status);
    abrir(`<div class="csa-painel__cabecalho"><h2>Detalhes da Visita Mediada</h2><button type="button" data-fechar-painel aria-label="Fechar painel">×</button></div>
      <span class="csa-painel__status csa-painel__status--${escapar(status.valor)}">${escapar(status.rotulo)}</span>
      <div class="csa-painel__dados"><h3 class="csa-painel__evento">${escapar(visita.instituicao)}</h3>
      ${campo('Responsável', visita.nome_responsavel)}${campo('Telefone', visita.telefone)}${campo('E-mail', visita.email)}
      ${campo('Instituição', visita.instituicao)}${campo('Espaço', visita.local)}
      ${campo('Data', csaAgendaModelo.formatarDia(visita.data_inicio.slice(0, 10)))}
      ${campo('Horário', `${visita.data_inicio.slice(11, 16)} às ${visita.data_fim.slice(11, 16)}`)}
      ${campo('Quantidade de pessoas', visita.quantidade_pessoas)}${campo('Faixa etária', visita.faixa_etaria)}</div>`, 'Detalhes da visita mediada');
  }
  return { fechar, mostrarDetalhes, mostrarCadastro, mostrarVisita };
})();

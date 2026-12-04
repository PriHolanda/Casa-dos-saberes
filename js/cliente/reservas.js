const csaReservas = (() => {
  const formulario = document.getElementById('csa-reservas-form');
  const perguntas = document.getElementById('csa-reservas-perguntas');
  const mensagem = document.getElementById('csa-reservas-mensagem');
  const enviar = formulario.querySelector('[type="submit"]');
  const reserva = csaProgramacao.lerReserva(new URLSearchParams(location.search));
  // A mesma condição está no CSS: telefones/tablets de toque usam mobile também na horizontal.
  const visaoMobile = window.matchMedia('(max-width: 760px), (hover: none) and (pointer: coarse)');
  let definicao;
  let capacidade;
  let tentouEnviar = false;
  let errosExibidos = {};

  function atualizarApresentacao() {
    if (!definicao) return;
    definicao.perguntas.forEach(pergunta => {
      const base = csaPerguntaBase.id(pergunta);
      const bloco = document.getElementById(`${base}-erro`).closest('[data-pergunta-id]');
      const textos = csaReservasModelo.apresentacao(pergunta, visaoMobile.matches);
      bloco.querySelector('.csa-pergunta__titulo').textContent = textos.titulo;
      if (pergunta.tipo === 'aberta') document.getElementById(base).placeholder = textos.descricao;
      const descricao = document.getElementById(`${base}-descricao`);
      if (descricao) { descricao.textContent = textos.descricao; descricao.hidden = !textos.descricao; }
      if (pergunta.tipo === 'anexo') document.getElementById(base).setAttribute('aria-label', textos.titulo);
    });
  }
  visaoMobile.addEventListener('change', atualizarApresentacao);

  function avisar(texto, erro = false) {
    mensagem.textContent = texto;
    mensagem.hidden = !texto;
    mensagem.classList.toggle('csa-reservas__mensagem--erro', erro);
  }

  function atualizarRecorrencia() {
    const campo = formulario.elements['data-fim-recorrencia'];
    const mostrar = csaReservasModelo.temRecorrencia(formulario.elements.periodicidade.value);
    campo.closest('[data-pergunta-id]').hidden = !mostrar;
    campo.disabled = !mostrar;
    campo.required = mostrar;
    campo.min = reserva?.data || '';
  }

  function coletarRespostas() {
    const dados = new FormData(formulario);
    return Object.fromEntries(definicao.perguntas.map(pergunta => {
      if (pergunta.id === 'publico' && reserva) return [pergunta.id, capacidade ?? null];
      let valor;
      if (pergunta.tipo === 'anexo') {
        valor = document.getElementById(csaPerguntaBase.id(pergunta)).files[0] || null;
      } else if (pergunta.tipo === 'termo') valor = dados.has(pergunta.id);
      else if (pergunta.tipo === 'escolha' && pergunta.multipla) valor = dados.getAll(pergunta.id);
      else valor = dados.get(pergunta.id) ?? '';
      return [pergunta.id, valor];
    }));
  }

  function exibirErros(erros) {
    errosExibidos = erros;
    definicao.perguntas.forEach(pergunta => {
      const base = csaPerguntaBase.id(pergunta);
      const aviso = document.getElementById(`${base}-erro`);
      const bloco = aviso.closest('[data-pergunta-id]');
      aviso.textContent = erros[pergunta.id] || '';
      aviso.hidden = !erros[pergunta.id];
      bloco.classList.toggle('csa-pergunta--invalida', Boolean(erros[pergunta.id]));
      bloco.querySelectorAll('input, textarea').forEach(campo => {
        if (erros[pergunta.id]) campo.setAttribute('aria-invalid', 'true');
        else campo.removeAttribute('aria-invalid');
      });
    });
  }

  function atualizarAnexo(id) {
    const pergunta = definicao.perguntas.find(item => item.id === id);
    const campo = document.getElementById(csaPerguntaBase.id(pergunta));
    const bloco = campo.closest('[data-pergunta-id]');
    const arquivo = campo.files[0];
    const resumo = bloco.querySelector('.csa-pergunta__arquivo');
    resumo.hidden = !arquivo;
    bloco.querySelector('.csa-pergunta__arquivo-nome').textContent = arquivo ? `${arquivo.name} · ${(arquivo.size / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} MB` : '';
    const erros = { ...errosExibidos };
    const erro = arquivo ? csaReservasModelo.validarResposta(pergunta, arquivo) : '';
    if (erro) erros[id] = erro;
    else delete erros[id];
    exibirErros(erros);
  }

  async function carregar() {
    try {
      const [dados, capacidadeEspaco] = await Promise.all([
        csaDadosReservas.consultarFormulario('reservas', Boolean(reserva)),
        reserva && csaProgramacao.consultarCapacidade(reserva)
      ]);
      capacidade = capacidadeEspaco;
      if (reserva) {
        const pergunta = dados.perguntas.find(item => item.id === 'publico');
        pergunta.descricao = capacidade === undefined ? 'Capacidade indisponível' : '';
      }
      definicao = csaReservasModelo.prepararDefinicao(dados);
      perguntas.innerHTML = ['principal', 'complementar'].map(coluna => `<div class="csa-reservas__coluna csa-reservas__coluna--${coluna}">
        ${definicao.perguntas.filter(pergunta => pergunta.coluna === coluna).sort((a, b) => a.ordem - b.ordem)
          .map(pergunta => csaPerguntasReserva.renderizar(pergunta)).join('')}
      </div>`).join('');
      if (reserva) {
        const campo = formulario.elements.publico;
        campo.value = capacidade ?? '';
        campo.readOnly = true;
      }
      atualizarApresentacao();
      atualizarRecorrencia();
      enviar.disabled = false;
    } catch {
      avisar('Não foi possível carregar o formulário. Atualize a página para tentar novamente.', true);
    } finally { perguntas.setAttribute('aria-busy', 'false'); }
  }

  formulario.addEventListener('submit', evento => {
    evento.preventDefault();
    if (!definicao) return;
    tentouEnviar = true;
    atualizarRecorrencia();
    const respostas = coletarRespostas();
    const erros = csaReservasModelo.validar(definicao, respostas, reserva?.data);
    exibirErros(erros);
    if (Object.keys(erros).length) {
      avisar('Revise as perguntas indicadas para continuar.', true);
      formulario.querySelector('[aria-invalid="true"]').focus();
      return;
    }
    const detalhe = csaReservasModelo.prepararEnvio(definicao, respostas, reserva?.data);
    document.dispatchEvent(new CustomEvent('csa:reserva-preparada', { detail: { ...detalhe, ...(reserva && { reserva }) } }));
  });

  formulario.addEventListener('input', evento => {
    if (!definicao || !evento.target.closest('[data-pergunta-id]')) return;
    if (evento.target.name === 'periodicidade') atualizarRecorrencia();
    avisar('');
    if (tentouEnviar) exibirErros(csaReservasModelo.validar(definicao, coletarRespostas(), reserva?.data));
  });

  formulario.addEventListener('change', evento => {
    if (!definicao || evento.target.type !== 'file') return;
    atualizarAnexo(evento.target.name);
    if (tentouEnviar) exibirErros(csaReservasModelo.validar(definicao, coletarRespostas(), reserva?.data));
  });

  formulario.addEventListener('click', evento => {
    const botao = evento.target.closest('[data-remover-anexo]');
    if (!botao || !definicao) return;
    const pergunta = definicao.perguntas.find(item => item.id === botao.dataset.removerAnexo);
    const campo = document.getElementById(csaPerguntaBase.id(pergunta));
    campo.value = '';
    atualizarAnexo(pergunta.id);
    avisar('');
    if (tentouEnviar) exibirErros(csaReservasModelo.validar(definicao, coletarRespostas(), reserva?.data));
    campo.focus();
  });

  const pronto = carregar();
  return { pronto, atualizarRecorrencia };
})();

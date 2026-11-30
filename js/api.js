const csaApi = (() => {
  const baseUrl = (globalThis.csaConfig?.apiUrl || 'http://127.0.0.1:8000').replace(/\/+$/, '');
  const chave = 'csa-sessao';
  const mensagemExpirada = 'Sua sessão expirou. Entre novamente.';
  let geracaoSessao = 0;
  let renovacao;
  function sessao() {
    try { return JSON.parse(sessionStorage.getItem(chave)); } catch { return null; }
  }
  function sair() {
    geracaoSessao++;
    sessionStorage.removeItem(chave);
    const paginaLogin = '/pages/login.html';
    if (location.pathname === paginaLogin) {
      location.replace(paginaLogin);
      return;
    }
    const destino = `${location.pathname}${location.search}${location.hash}`;
    location.replace(`${paginaLogin}?next=${encodeURIComponent(destino)}`);
  }
  async function enviar(caminho, metodo, dados, token) {
    const multipart = typeof FormData !== 'undefined' && dados instanceof FormData;
    try {
      return await fetch(`${baseUrl}${caminho}`, {
        method: metodo,
        headers: { ...(dados && !multipart ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        ...(dados ? { body: multipart ? dados : JSON.stringify(dados) } : {})
      });
    } catch { throw new Error('Não foi possível conectar ao servidor. Verifique se os serviços estão em execução.'); }
  }
  function guardarSessao(tokens) {
    if (!tokens?.access_token || !Number.isFinite(tokens.expires_in) || tokens.expires_in <= 0) {
      throw new Error('O servidor não retornou uma sessão válida.');
    }
    const agora = Date.now();
    const atual = {
      token: tokens.access_token,
      expira: agora + tokens.expires_in * 1000,
      refreshToken: tokens.refresh_token,
      refreshExpira: tokens.refresh_expires_in > 0 ? agora + tokens.refresh_expires_in * 1000 : null
    };
    sessionStorage.setItem(chave, JSON.stringify(atual));
    return atual;
  }
  async function renovarTokens(token, geracao) {
    const resposta = await enviar('/usuarios/refresh', 'POST', { refresh_token: token });
    if (geracao !== geracaoSessao) throw new Error(mensagemExpirada);
    if (resposta.status === 401) return null;
    if (!resposta.ok) throw new Error('Não foi possível renovar a sessão. Tente novamente.');
    const tokens = await resposta.json();
    if (geracao !== geracaoSessao) throw new Error(mensagemExpirada);
    return guardarSessao(tokens);
  }
  async function renovar(anterior, geracao) {
    if (geracao !== geracaoSessao) throw new Error(mensagemExpirada);
    const atual = sessao();
    if (atual?.token && atual.token !== anterior?.token && atual.expira > Date.now()) return atual;
    if (!atual?.refreshToken || (atual.refreshExpira && atual.refreshExpira <= Date.now())) return null;
    if (renovacao?.geracao === geracao) return renovacao.promessa;
    const promessa = renovarTokens(atual.refreshToken, geracao);
    renovacao = { promessa, geracao };
    try { return await promessa; }
    finally {
      if (renovacao?.promessa === promessa) renovacao = undefined;
    }
  }
  async function requisitar(caminho, { metodo = 'GET', dados, autenticado = true, formato = 'json' } = {}) {
    const geracao = geracaoSessao;
    let atual = autenticado ? sessao() : null;
    if (autenticado && (!atual?.token || !(atual.expira > Date.now()))) {
      atual = await renovar(atual, geracao);
      if (!atual) {
        if (geracao === geracaoSessao) sair();
        throw new Error(mensagemExpirada);
      }
    }
    let resposta = await enviar(caminho, metodo, dados, atual?.token);
    if (autenticado && resposta.status === 401) {
      const nova = await renovar(atual, geracao);
      if (nova) {
        atual = nova;
        resposta = await enviar(caminho, metodo, dados, atual.token);
      }
      if (resposta.status === 401 && geracao === geracaoSessao && sessao()?.token === atual.token) sair();
    }
    if (resposta.ok && formato === 'pdf') {
      const arquivo = await resposta.blob();
      if (arquivo.type !== 'application/pdf' || !arquivo.size) throw new Error('O servidor não retornou um relatório PDF.');
      return arquivo;
    }
    const corpo = resposta.status === 204 ? null : await resposta.json().catch(() => null);
    if (!resposta.ok) {
      const detalhe = corpo?.detail;
      throw new Error(Array.isArray(detalhe) ? detalhe.map(item => `${item.loc?.slice(1).join('.')}: ${item.msg}`).join('; ') : typeof detalhe === 'string' ? detalhe : `Não foi possível concluir a operação (HTTP ${resposta.status}).`);
    }
    return corpo;
  }
  async function entrar(email, senha) {
    const tokens = await requisitar('/usuarios/login', { metodo: 'POST', dados: { email, senha }, autenticado: false });
    geracaoSessao++;
    guardarSessao(tokens);
    return requisitar('/usuarios/me');
  }
  async function baixarPdf(rota, nome) {
    const arquivo = await requisitar(rota, { formato: 'pdf' });
    const url = URL.createObjectURL(arquivo);
    const link = document.createElement('a');
    link.href = url;
    link.download = nome;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function exportarAgendamentos(tipo, data_inicio, data_fim, status = 'todos') {
    const parametros = new URLSearchParams({ tipo, data_inicio, data_fim, status });
    const sufixo = status === 'todos' ? '' : `-${status}`;
    return baixarPdf(`/relatorios/agendamentos?${parametros}`, `relatorio-${tipo}-${data_inicio}-a-${data_fim}${sufixo}.pdf`);
  }
  return { requisitar, entrar, sair, sessao, baixarPdf, exportarAgendamentos };
})();

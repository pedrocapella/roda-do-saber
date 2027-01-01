// Guarda email, nomes e respostas no aparelho e, se ele estiver ligado ao GitHub, envia as respostas
// para o repositório privado, num arquivo CSV por edição e por mês.
const Dados = (() => {
  const CHAVE = 'roda-do-saber';
  const COLUNAS = ['id', 'data', 'edicao', 'email', 'nome', 'ronda', 'modo', 'tema', 'cartao', 'pergunta', 'resposta', 'certa', 'acertou'];
  const API = 'https://api.github.com/repos/' + REPOSITORIO;
  const vazio = () => ({ email: '', nomes: {}, respostas: [], fila: [], chave: '' });
  let d = vazio();
  try {
    const antigo = localStorage.getItem(CHAVE + '-3-4');
    d = { ...d, ...JSON.parse(localStorage.getItem(CHAVE) || antigo) };
  } catch {}
  let envio = null;

  function guardar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(d)); localStorage.removeItem(CHAVE + '-3-4'); } catch {}
  }
  const codigo = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // CSV
  const texto = (v) => String(v === true ? 'Sim' : v === false ? 'Não' : v ?? '').replace(/[\t\r\n]/g, ' ').replace(/^[=+@-]/, "'$&");
  const linhaCsv = (r) => COLUNAS.map((c) => '"' + texto(r[c]).replace(/"/g, '""') + '"').join(',');
  function lerCsv(csv) {
    return csv.replace(/^\ufeff/, '').split('\n').slice(1).filter(Boolean).map((l) => {
      const v = [...l.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map((m) => m[1].replace(/""/g, '"'));
      const r = Object.fromEntries(COLUNAS.map((c, i) => [c, v[i]]));
      return { ...r, acertou: r.acertou === 'Sim' };
    });
  }
  const paraBase64 = (t) => btoa(Array.from(new TextEncoder().encode(t), (b) => String.fromCharCode(b)).join(''));
  const deBase64 = (t) => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

  // GitHub
  async function pedir(caminho, opcoes = {}, chave = d.chave) {
    const r = await fetch(API + caminho, {
      cache: 'no-store', ...opcoes,
      headers: { Authorization: 'Bearer ' + chave, Accept: 'application/vnd.github+json' }
    });
    if (!r.ok) throw Object.assign(new Error('GitHub ' + r.status), { status: r.status });
    return r.json();
  }
  async function lerArquivo(caminho) {
    try {
      const a = await pedir('/contents/' + caminho);
      if (a.encoding !== 'base64') throw new Error('arquivo grande demais');
      return { sha: a.sha, csv: deBase64(a.content) };
    } catch (e) {
      if (e.status === 404) return { csv: '\ufeff' + COLUNAS.join(',') + '\n' };
      throw e;
    }
  }
  const caminhoDe = (r) => `respostas/${r.edicao.replace(/[^0-9]+/g, '-').replace(/^-|-$/g, '')}/${r.data.slice(0, 7)}.csv`;

  async function gravar(caminho, linhas) {
    for (let tentativa = 0; ; tentativa++) {
      const a = await lerArquivo(caminho);
      const novas = linhas.filter((r) => !a.csv.includes('"' + r.id + '"'));
      if (!novas.length) return;
      const corpo = { message: `Respostas: ${novas.length}`, content: paraBase64(a.csv + novas.map(linhaCsv).join('\n') + '\n'), sha: a.sha };
      try { await pedir('/contents/' + caminho, { method: 'PUT', body: JSON.stringify(corpo) }); return; }
      // Outro aparelho gravou no mesmo instante: lê de novo e repete.
      catch (e) { if (![409, 422].includes(e.status) || tentativa > 2) throw e; }
    }
  }
  async function enviarTudo() {
    const grupos = {};
    d.respostas.filter((r) => d.fila.includes(r.id)).forEach((r) => (grupos[caminhoDe(r)] ||= []).push(r));
    for (const [caminho, linhas] of Object.entries(grupos)) {
      await gravar(caminho, linhas);
      const feitas = new Set(linhas.map((r) => r.id));
      d.fila = d.fila.filter((id) => !feitas.has(id));
      guardar();
    }
  }

  return {
    codigo,
    email: () => d.email,
    guardarEmail(email) { d.email = email; guardar(); },
    nomes: () => d.nomes[d.email] || [],
    guardarNome(nome) {
      const lista = d.nomes[d.email] || [];
      const igual = lista.find((n) => n.toLowerCase() === nome.toLowerCase());
      d.nomes[d.email] = [igual || nome, ...lista.filter((n) => n !== igual)].slice(0, 8);
      guardar();
      return igual || nome;
    },
    vistos(nome, edicao) {
      const v = {};
      d.respostas.filter((r) => r.email === d.email && r.nome === nome && r.edicao === edicao)
        .forEach((r) => { v[r.cartao] = (v[r.cartao] || 0) + 1; });
      return v;
    },
    registar(r) {
      const linha = { id: codigo(), data: new Date().toISOString(), email: d.email, ...r };
      d.respostas = [...d.respostas, linha].slice(-5000);
      d.fila = [...d.fila, linha.id].slice(-5000);
      guardar();
    },
    ligado: () => !!d.chave,
    porEnviar: () => d.fila.length,
    // Só aceita a chave se ela abrir o repositório certo, com escrita, e se ele for mesmo privado.
    async ligar(chave) {
      const r = await pedir('', {}, chave);
      if (!r.private) throw Object.assign(new Error(), { status: 'publico' });
      if (!r.permissions?.push) throw Object.assign(new Error(), { status: 403 });
      d.chave = chave;
      guardar();
    },
    desligar() { d.chave = ''; guardar(); },
    // Só sai da fila o que o GitHub confirmar. Sem internet, tenta de novo na próxima vez.
    enviar() {
      if (!d.chave || !d.fila.length) return Promise.resolve();
      return envio ||= enviarTudo().finally(() => { envio = null; });
    },
    respostas: () => d.respostas,
    // Respostas de todos os aparelhos, juntas com as deste.
    async todas() {
      await this.enviar();
      const mapa = new Map();
      for (const e of EDICOES) {
        let arquivos = [];
        try { arquivos = await pedir('/contents/respostas/' + e.id); } catch (erro) { if (erro.status !== 404) throw erro; }
        for (const a of arquivos.filter((x) => x.name.endsWith('.csv'))) {
          lerCsv((await lerArquivo(a.path)).csv).forEach((r) => mapa.set(r.id, r));
        }
      }
      d.respostas.forEach((r) => mapa.set(r.id, r));
      return [...mapa.values()];
    },
    tabela: (linhas) => [COLUNAS, ...linhas.map((r) => COLUNAS.map((c) => texto(r[c])))].map((l) => l.join('\t')).join('\n'),
    apagar() { d = vazio(); guardar(); }
  };
})();

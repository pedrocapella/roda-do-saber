// Guarda email, nomes e respostas no aparelho e, se houver planilha ligada, envia as respostas para ela.
const Dados = (() => {
  const CHAVE = 'roda-do-saber-' + EDICAO.id;
  const vazio = () => ({ email: '', nomes: {}, respostas: [], fila: [] });
  let d = vazio();
  try { d = { ...d, ...JSON.parse(localStorage.getItem(CHAVE)) }; } catch {}
  let aEnviar = false;

  function guardar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(d)); } catch {}
  }
  const codigo = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const minhas = () => d.respostas.filter((r) => r.email === d.email);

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
    respostas: minhas,
    vistos(nome) {
      const v = {};
      minhas().filter((r) => r.nome === nome).forEach((r) => { v[r.cartao] = (v[r.cartao] || 0) + 1; });
      return v;
    },
    registar(r) {
      const linha = { id: codigo(), data: new Date().toISOString(), edicao: EDICAO.nome, email: d.email, ...r };
      d.respostas = [...d.respostas, linha].slice(-5000);
      d.fila = [...d.fila, linha.id].slice(-5000);
      guardar();
    },
    // Só sai da fila o que a planilha confirmar. Sem internet, tenta de novo na próxima vez.
    async enviar() {
      if (!EDICAO.planilha || !d.fila.length || aEnviar) return;
      aEnviar = true;
      try {
        const lote = d.respostas.filter((r) => d.fila.includes(r.id)).slice(0, 200);
        const res = await fetch(EDICAO.planilha, { method: 'POST', body: JSON.stringify({ respostas: lote }) });
        const { gravadas = [] } = await res.json();
        d.fila = d.fila.filter((id) => !gravadas.includes(id));
        guardar();
      } catch {}
      aEnviar = false;
    },
    tabela() {
      const colunas = ['data', 'edicao', 'email', 'nome', 'ronda', 'modo', 'tema', 'cartao', 'pergunta', 'resposta', 'certa', 'acertou'];
      const celula = (v) => String(v === true ? 'Sim' : v === false ? 'Não' : v).replace(/[\t\n]/g, ' ').replace(/^[=+@-]/, "'$&");
      return [colunas, ...minhas().map((r) => colunas.map((c) => r[c]))].map((l) => l.map(celula).join('\t')).join('\n');
    },
    apagar() { d = vazio(); guardar(); }
  };
})();

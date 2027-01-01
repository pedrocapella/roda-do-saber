// No aparelho ficam só o email, os nomes, os cartões já vistos (para não repetir) e as respostas
// que ainda não foram enviadas para o arquivo da família. Depois de enviadas, saem daqui.
const Dados = (() => {
  const CHAVE = 'roda-do-saber';
  const vazio = () => ({ email: '', nomes: {}, vistos: {}, porEnviar: [] });
  const ler = (chave) => { try { return JSON.parse(localStorage.getItem(chave)); } catch { return null; } };
  const quem = (email, nome, edicao) => [email, nome, edicao].join('|');
  let aEnviar = false;
  let d = vazio();

  function marcar(r) {
    const v = d.vistos[quem(r.email, r.nome, r.edicao)] ||= {};
    v[r.cartao] = (v[r.cartao] || 0) + 1;
  }
  function guardar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(d)); } catch {}
  }

  const salvo = ler(CHAVE) || ler(CHAVE + '-3-4');
  if (salvo) {
    d.email = salvo.email || '';
    d.nomes = salvo.nomes || {};
    d.vistos = salvo.vistos || {};
    d.porEnviar = salvo.porEnviar || salvo.respostas || [];
    // Versões anteriores guardavam todas as respostas e a chave do GitHub.
    if (salvo.respostas) salvo.respostas.forEach(marcar);
    guardar();
    try { localStorage.removeItem(CHAVE + '-3-4'); } catch {}
  }
  const codigo = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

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
    vistos: (nome, edicao) => d.vistos[quem(d.email, nome, edicao)] || {},
    registar(r) {
      const linha = { id: codigo(), data: new Date().toISOString(), email: d.email, ...r };
      marcar(linha);
      d.porEnviar = [...d.porEnviar, linha].slice(-5000);
      guardar();
    },
    // Só sai da fila o que o arquivo confirmar. Sem internet, tenta de novo na próxima vez.
    async enviar() {
      if (!ARQUIVO || aEnviar) return;
      aEnviar = true;
      try {
        while (d.porEnviar.length) {
          const res = await fetch(ARQUIVO, { method: 'POST', body: JSON.stringify({ respostas: d.porEnviar.slice(0, 200) }) });
          const { gravadas = [] } = await res.json();
          if (!gravadas.length) break;
          d.porEnviar = d.porEnviar.filter((r) => !gravadas.includes(r.id));
          guardar();
        }
      } catch {}
      aEnviar = false;
    }
  };
})();

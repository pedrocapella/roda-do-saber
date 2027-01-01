const app = document.getElementById('app');
const LETRAS = 'ABCDE';
const SETA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg>';
const VISTO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13l5 5L20 6"/></svg>';
const POR_RONDA = 10;
let ronda = null;
let jogador = null;
let edicao = null;

function baralhar(lista) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function ponto(r, graus) {
  const a = graus * Math.PI / 180;
  return (200 + r * Math.sin(a)).toFixed(1) + ' ' + (200 - r * Math.cos(a)).toFixed(1);
}

function icone(tema) {
  return `<svg viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${tema.icone}</svg>`;
}

// A mesma arte dos cartões impressos. Colorida no início; em marca d'água no cartão, com a fatia do tema pintada.
function roda({ classe = '', traco = '#221f4b', destaque = null } = {}) {
  // No cartão, a ordem avança até a fatia do tema ficar à esquerda, onde se vê sempre.
  const k = TEMAS.findIndex((t) => t.id === destaque);
  const temas = k < 0 ? TEMAS : TEMAS.map((_, i) => TEMAS[(i + k + 2) % 8]);
  const fatias = temas.map((t, i) => {
    const a = i * 45, b = a + 45;
    const cor = destaque === null ? t.cor : (destaque === t.id ? t.cor : 'none');
    return `<path fill="${cor}" ${destaque ? 'fill-opacity=".45"' : ''} d="M${ponto(110, a)}L${ponto(189, a)}A189 189 0 0 1 ${ponto(189, b)}L${ponto(110, b)}A110 110 0 0 0 ${ponto(110, a)}Z"/>`;
  }).join('');
  const icones = temas.map((t, i) => {
    const [x, y] = ponto(150, i * 45 + 22.5).split(' ').map(Number);
    return `<g transform="translate(${(x - 34).toFixed(1)} ${(y - 34).toFixed(1)}) scale(.34)">${t.icone}</g>`;
  }).join('');
  const sinal = 'M165 168C165 120 237 120 237 166C237 196 201 196 201 224M201 267V267.5';
  return `<svg class="${classe}" viewBox="0 0 400 400" fill="none" stroke="${traco}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="200" cy="200" r="196" fill="#fff"/>${fatias}
    <circle cx="200" cy="200" r="103" stroke-dasharray="1 8"/>
    <path d="${sinal}" stroke-width="36"/><path d="${sinal}" stroke="${destaque ? '#fff' : '#f8cb3f'}" stroke-width="30"/>
    <g stroke-width="6.5">${icones}</g></svg>`;
}

function seguro(t) {
  return String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function mostrar(html, jogando, cor) {
  document.body.classList.toggle('jogando', !!jogando);
  document.body.style.setProperty('--cor', cor || '#f8cb3f');
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', jogando ? cor : '#221f4b');
  app.innerHTML = html;
  window.scrollTo(0, 0);
}

function ir(destino) {
  if (location.hash === destino) navegar(); else location.hash = destino;
}

function barra(destino, texto, direita = '') {
  return `<div class="barra"><button class="voltar" data-ir="${destino}">${SETA}${texto}</button><span class="conta">${direita}</span></div>`;
}

// A capa: escolhe-se a edição antes de entrar.
function inicio() {
  jogador = null;
  mostrar(`<section class="tela inicio">${roda({ classe: 'roda' })}
    <h1>Roda do Saber</h1>
    <div class="edicoes">${EDICOES.map((e) => CARTOES[e.id].length
      ? `<button class="jogar" data-edicao="${e.id}">${e.nome}</button>`
      : `<button class="jogar" disabled>${e.nome}<small>Em breve</small></button>`).join('')}</div>
    <button class="discreto" data-ir="#estatisticas">Estatísticas</button></section>`);
  app.querySelectorAll('[data-edicao]').forEach((b) => b.addEventListener('click', () => {
    edicao = EDICOES.find((e) => e.id === b.dataset.edicao);
    ir('#quem');
  }));
}

// Entrada: o email fica guardado no aparelho; o nome é pedido sempre que se começa.
function pedirEmail() {
  mostrar(`<section class="tela escolha">${barra('#inicio', 'Início')}
    <form class="entrada" novalidate>
      <h1><label for="email">Qual é o seu email?</label></h1>
      <input id="email" type="email" inputmode="email" autocomplete="email" autocapitalize="none" maxlength="120" value="${seguro(Dados.email())}">
      <p class="erro" role="alert"></p>
      <p class="nota">Se for uma criança a jogar, use o email de um adulto da família. ${Dados.ligado() ? 'O email, o nome e as respostas vão para um arquivo privado de quem organiza o jogo.' : 'O email, o nome e as respostas ficam guardados só neste aparelho.'}</p>
      <button class="jogar">Continuar</button>
    </form></section>`);
  const campo = app.querySelector('input');
  campo.focus({ preventScroll: true });
  app.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = campo.value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      app.querySelector('.erro').textContent = 'Confira o email. Falta alguma parte, como @ ou .com.';
      return campo.focus();
    }
    Dados.guardarEmail(email);
    ir(edicao ? '#quem' : '#inicio');
  });
}

function pedirNome() {
  if (!Dados.email()) return ir('#email');
  const nomes = Dados.nomes();
  mostrar(`<section class="tela escolha">${barra('#inicio', 'Início')}
    <form class="entrada" novalidate>
      <h1><label for="nome">Quem vai jogar?</label></h1>
      ${nomes.length ? `<div class="nomes">${nomes.map((n) => `<button type="button" class="aleatorio">${seguro(n)}</button>`).join('')}</div><p>Ou escreva outro nome:</p>` : ''}
      <input id="nome" autocomplete="off" autocapitalize="words" maxlength="30">
      <p class="erro" role="alert"></p>
      <button class="jogar">Começar</button>
      <p class="nota">Email: ${seguro(Dados.email())} <button type="button" class="ligacao" data-ir="#email">Trocar</button></p>
    </form></section>`);
  const entrar = (nome) => { jogador = Dados.guardarNome(nome); ir('#temas'); };
  app.querySelectorAll('.nomes button').forEach((b, i) => b.addEventListener('click', () => entrar(nomes[i])));
  const campo = app.querySelector('input');
  if (!nomes.length) campo.focus({ preventScroll: true });
  app.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const nome = campo.value.trim().replace(/\s+/g, ' ');
    if (!nome) { app.querySelector('.erro').textContent = 'Escreva o nome de quem vai jogar.'; return campo.focus(); }
    entrar(nome);
  });
}

function escolha() {
  mostrar(`<section class="tela escolha">${barra('#quem', 'Jogador', seguro(jogador))}
    <h1>O que vamos jogar?</h1>
    <button class="aleatorio" data-ir="#jogar-todos">${roda()}<span>Aleatório</span></button>
    <div class="temas">${TEMAS.map((t) => `<button class="tema" style="--cor:${t.cor}" data-ir="#jogar-${t.id}">${icone(t)}<span>${t.nome}</span></button>`).join('')}</div>
  </section>`);
}

// Dez cartões por ronda, começando pelos que esta pessoa viu menos vezes.
function comecar(id) {
  const vistos = Dados.vistos(jogador, edicao.nome);
  const todos = CARTOES[edicao.id];
  const cartoes = baralhar(id === 'todos' ? todos : todos.filter((c) => c.t === id))
    .sort((a, b) => (vistos[a.id] || 0) - (vistos[b.id] || 0)).slice(0, POR_RONDA);
  ronda = { id, codigo: Dados.codigo(), cartoes: baralhar(cartoes), i: 0, respostas: [] };
  cartao();
}

function cartao() {
  const c = ronda.cartoes[ronda.i];
  if (!c) return balanco();
  const tema = TEMAS.find((t) => t.id === c.t);
  const opcoes = baralhar([c.c, ...c.o]);
  mostrar(`<section class="tela jogo">${barra('#temas', 'Temas', `${ronda.i + 1} de ${ronda.cartoes.length}`)}
    <article class="cartao">${roda({ classe: 'marca', traco: '#dcdbe8', destaque: tema.id })}
      <p class="nome">${tema.nome}</p>
      <h1 class="pergunta" tabindex="-1"><span>${c.p}</span></h1>
      <div class="opcoes">${opcoes.map((o, i) => `<button class="opcao"><b>${LETRAS[i]}</b><span>${o}</span></button>`).join('')}</div>
    </article></section>`, true, tema.cor);
  app.querySelector('.pergunta').focus({ preventScroll: true });
  app.querySelectorAll('.opcao').forEach((b, i) => b.addEventListener('click', () => responder(c, opcoes, i)));
}

function responder(c, opcoes, escolhida) {
  const acertou = opcoes[escolhida] === c.c;
  ronda.respostas.push({ c, acertou });
  Dados.registar({
    edicao: edicao.nome, ronda: ronda.codigo, nome: jogador, modo: ronda.id === 'todos' ? 'Aleatório' : 'Tema',
    tema: TEMAS.find((t) => t.id === c.t).nome, cartao: c.id, pergunta: c.p,
    resposta: opcoes[escolhida], certa: c.c, acertou
  });
  app.querySelectorAll('.opcao').forEach((b, i) => {
    b.disabled = true;
    if (opcoes[i] === c.c) {
      b.classList.add('certa');
      b.querySelector('b').innerHTML = VISTO;
    } else if (i === escolhida) b.classList.add('escolhida');
  });
  if (acertou) app.querySelector('.marca').classList.add('gira');
  const ultimo = ronda.i + 1 === ronda.cartoes.length;
  const painel = document.createElement('div');
  painel.className = 'resposta';
  painel.innerHTML = `<h2 tabindex="-1">${acertou ? 'Você acertou!' : 'Você errou!'}</h2>
    ${acertou ? '' : `<p>A resposta certa é <strong>${c.c}</strong>.</p>`}<p>${c.e}</p>
    <button class="proximo">${ultimo ? 'Ver o resultado' : 'Próximo cartão'}</button>`;
  app.querySelector('.jogo').append(painel);
  painel.querySelector('.proximo').addEventListener('click', () => { ronda.i++; cartao(); });
  painel.querySelector('h2').focus({ preventScroll: true });
}

function balanco() {
  const r = ronda.respostas;
  const certas = r.filter((x) => x.acertou).length;
  const erros = r.filter((x) => !x.acertou);
  Dados.enviar().catch(() => {});
  mostrar(`<section class="tela fim">
    <h1 tabindex="-1">Fim da rodada, ${seguro(jogador)}!</h1>
    <div class="placar"><p><b>${certas}</b>${certas === 1 ? 'acerto' : 'acertos'}</p><p><b>${erros.length}</b>${erros.length === 1 ? 'erro' : 'erros'}</p></div>
    <div class="pontos" aria-hidden="true">${r.map((x) => `<i style="--cor:${TEMAS.find((t) => t.id === x.c.t).cor}" class="${x.acertou ? 'sim' : ''}">${x.acertou ? VISTO : ''}</i>`).join('')}</div>
    ${erros.length ? `<h2>Para rever</h2><ul class="rever">${erros.map(({ c }) => `<li style="--cor:${TEMAS.find((t) => t.id === c.t).cor}"><span>${c.p}</span><strong>${c.c}</strong></li>`).join('')}</ul>` : '<p class="tudo">Você acertou todas!</p>'}
    <div class="decidir"><h2>Quer jogar de novo?</h2>
      <button class="jogar" data-ir="#jogar-${ronda.id}">Recomeçar</button>
      <div class="par"><button class="proximo" data-ir="#temas">Outro tema</button><button class="proximo" data-ir="#inicio">Sair</button></div></div>
  </section>`);
  app.querySelector('h1').focus({ preventScroll: true });
}

// Resumo para os adultos: por pessoa, acertos em cada tema e cartões com mais erros.
function resumo(todas) {
  const grupos = {};
  todas.forEach((r) => (grupos[r.nome + '|' + r.edicao] ||= []).push(r));
  return Object.values(grupos).map((r) => {
    const temas = TEMAS.map((t) => {
      const d = r.filter((x) => x.tema === t.nome);
      return { ...t, n: d.length, ok: d.filter((x) => x.acertou).length };
    }).filter((t) => t.n).sort((a, b) => a.ok / a.n - b.ok / b.n);
    const falhas = {};
    r.filter((x) => !x.acertou).forEach((x) => { (falhas[x.cartao] ||= { p: x.pergunta, n: 0 }).n++; });
    const piores = Object.values(falhas).sort((a, b) => b.n - a.n).slice(0, 5);
    const rodadas = new Set(r.map((x) => x.ronda)).size;
    return `<article class="pessoa"><h2>${seguro(r[0].nome)}</h2><p>${seguro(r[0].edicao)}. ${rodadas} ${rodadas === 1 ? 'rodada' : 'rodadas'}, ${r.filter((x) => x.acertou).length} acertos em ${r.length} respostas.</p>
      <ul class="barras">${temas.map((t) => `<li><span>${t.nome}</span><span>${t.ok} de ${t.n}</span><div><i style="width:${Math.round(100 * t.ok / t.n)}%;background:${t.cor}"></i></div></li>`).join('')}</ul>
      ${piores.length ? `<h3>Cartões com mais erros</h3><ul class="lista">${piores.map((f) => `<li>${seguro(f.p)} (${f.n}×)</li>`).join('')}</ul>` : ''}</article>`;
  }).join('');
}

async function estatisticas() {
  const ligado = Dados.ligado();
  const pagina = (estado, linhas) => {
    mostrar(`<section class="tela escolha">${barra('#inicio', 'Início')}<h1>Estatísticas</h1>
      <p class="nota estado">${estado}</p>
      ${linhas ? resumo(linhas) || '<p>Ainda não há respostas. Jogue uma rodada e volte aqui.</p>' : ''}
      ${linhas?.length ? '<button class="proximo copiar">Copiar tudo para o Excel</button>' : ''}
      <button class="proximo" data-ir="#github">${ligado ? 'Ligação ao GitHub' : 'Ligar este aparelho ao GitHub'}</button>
      <button class="discreto apagar">Apagar os dados deste aparelho</button></section>`);
    app.querySelector('.copiar')?.addEventListener('click', async (e) => {
      const b = e.currentTarget;
      try { await navigator.clipboard.writeText(Dados.tabela(linhas)); b.textContent = 'Copiado. Cole numa planilha.'; }
      catch { b.textContent = 'Não foi possível copiar neste navegador.'; }
    });
    let confirmar = false;
    app.querySelector('.apagar').addEventListener('click', (e) => {
      if (!confirmar) { confirmar = true; e.currentTarget.textContent = 'Toque de novo para apagar tudo'; return; }
      Dados.apagar();
      estatisticas();
    });
  };
  if (!ligado) return pagina('Só as respostas dadas neste aparelho. Ligue ao GitHub para juntar as de todos.', Dados.respostas());
  pagina('A ler as respostas no GitHub…');
  let estado, linhas;
  try {
    linhas = await Dados.todas();
    estado = 'Respostas de todos os aparelhos ligados, guardadas no GitHub.';
  } catch (e) {
    linhas = Dados.respostas();
    estado = [401, 403, 404].includes(e.status)
      ? 'O GitHub recusou a chave deste aparelho. Pode ter expirado: ligue de novo. Por agora, só as respostas daqui.'
      : 'Sem ligação ao GitHub neste momento. Por agora, só as respostas deste aparelho.';
  }
  if (location.hash === '#estatisticas') pagina(estado, linhas);
}

// Liga o aparelho ao repositório privado. A chave fica só no aparelho.
function ligarGithub() {
  mostrar(`<section class="tela escolha">${barra('#estatisticas', 'Estatísticas')}
    <form class="entrada" novalidate>
      <h1><label for="chave">Ligar ao GitHub</label></h1>
      <p>${Dados.ligado() ? 'Este aparelho já está ligado. Para trocar a chave, cole a nova.' : 'Para adultos. Cole a chave de acesso ao repositório privado das respostas. Ela fica só neste aparelho.'}</p>
      <input id="chave" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="300">
      <p class="erro" role="alert"></p>
      <button class="jogar">Ligar</button>
      ${Dados.ligado() ? '<button type="button" class="discreto desligar">Desligar este aparelho</button>' : ''}
    </form></section>`);
  const erro = app.querySelector('.erro');
  app.querySelector('.desligar')?.addEventListener('click', () => { Dados.desligar(); ir('#estatisticas'); });
  app.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const chave = app.querySelector('input').value.trim();
    if (!/^[\w-]{20,}$/.test(chave)) { erro.textContent = 'Cole a chave completa. Ela começa por github_pat_.'; return; }
    const b = e.currentTarget.querySelector('.jogar');
    b.disabled = true;
    try {
      await Dados.ligar(chave);
      ir('#estatisticas');
    } catch (x) {
      erro.textContent = x.status === 401 ? 'O GitHub não reconhece esta chave. Confira se copiou tudo.'
        : x.status === 'publico' ? 'O repositório das respostas está público. Torne-o privado antes de ligar.'
        : x.status ? 'A chave não dá acesso de escrita ao repositório das respostas.'
        : 'Não consegui falar com o GitHub. Confira a internet e tente de novo.';
      b.disabled = false;
    }
  });
}

function navegar() {
  const h = location.hash.slice(1);
  const id = h.startsWith('jogar-') ? h.slice(6) : '';
  const valido = id === 'todos' || TEMAS.some((t) => t.id === id);
  if (h === 'quem' && !edicao) return ir('#inicio');
  if ((h === 'temas' || valido) && !jogador) return ir('#quem');
  if (valido) comecar(id);
  else if (h === 'temas') escolha();
  else if (h === 'quem') pedirNome();
  else if (h === 'email') pedirEmail();
  else if (h === 'estatisticas') estatisticas();
  else if (h === 'github') ligarGithub();
  else inicio();
}

app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ir]');
  if (b) ir(b.dataset.ir);
});
window.addEventListener('hashchange', navegar);
Dados.enviar().catch(() => {});
navegar();

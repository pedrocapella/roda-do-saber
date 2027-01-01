const app = document.getElementById('app');
const LETRAS = 'ABCDE';
const SETA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg>';
const VISTO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13l5 5L20 6"/></svg>';
let ronda = null;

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

function inicio() {
  mostrar(`<section class="tela inicio">${roda({ classe: 'roda' })}
    <div><h1>Roda do Saber</h1><p>Cinco respostas. Uma é sempre maluca.</p></div>
    <button class="jogar" data-ir="#temas">Jogar</button></section>`);
}

function escolha() {
  mostrar(`<section class="tela escolha">
    <div class="barra"><button class="voltar" data-ir="#inicio">${SETA}Início</button></div>
    <h1>O que vamos jogar?</h1>
    <button class="aleatorio" data-ir="#jogar-todos">${roda()}<span>Aleatório</span></button>
    <div class="temas">${TEMAS.map((t) => `<button class="tema" style="--cor:${t.cor}" data-ir="#jogar-${t.id}">${icone(t)}<span>${t.nome}</span></button>`).join('')}</div>
  </section>`);
}

function comecar(id) {
  const cartoes = id === 'todos' ? CARTOES : CARTOES.filter((c) => c.t === id);
  ronda = { id, cartoes: baralhar(cartoes), i: 0 };
  cartao();
}

function barraJogo(conta) {
  return `<div class="barra"><button class="voltar" data-ir="#temas">${SETA}Temas</button><span class="conta">${conta}</span></div>`;
}

function cartao() {
  const c = ronda.cartoes[ronda.i];
  if (!c) return fim();
  const tema = TEMAS.find((t) => t.id === c.t);
  const opcoes = baralhar([c.c, ...c.o]);
  const conta = ronda.id === 'todos' ? '' : `${ronda.i + 1} de ${ronda.cartoes.length}`;
  mostrar(`<section class="tela jogo">${barraJogo(conta)}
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
  app.querySelectorAll('.opcao').forEach((b, i) => {
    b.disabled = true;
    if (opcoes[i] === c.c) {
      b.classList.add('certa');
      b.querySelector('b').innerHTML = VISTO;
    } else if (i === escolhida) b.classList.add('escolhida');
  });
  if (acertou) app.querySelector('.marca').classList.add('gira');
  const painel = document.createElement('div');
  painel.className = 'resposta';
  painel.innerHTML = `<h2 tabindex="-1">${acertou ? 'Você acertou!' : 'Você errou!'}</h2>
    ${acertou ? '' : `<p>A resposta certa é <strong>${c.c}</strong>.</p>`}<p>${c.e}</p>
    <button class="proximo">Próximo cartão</button>`;
  app.querySelector('.jogo').append(painel);
  painel.querySelector('.proximo').addEventListener('click', () => { ronda.i++; cartao(); });
  painel.querySelector('h2').focus({ preventScroll: true });
}

function fim() {
  const tema = TEMAS.find((t) => t.id === ronda.id);
  mostrar(`<section class="tela fim">${barraJogo('')}
    <div class="meio">${roda({ classe: 'roda gira' })}<h1>Você viu todos os cartões${tema ? ' deste tema' : ''}!</h1></div>
    <button class="proximo" data-ir="#temas">Escolher outro tema</button>
    <button class="proximo" data-ir="#jogar-${ronda.id}">Jogar de novo</button></section>`, true, tema ? tema.cor : '#f8cb3f');
}

function navegar() {
  const h = location.hash.slice(1);
  const id = h.startsWith('jogar-') ? h.slice(6) : '';
  if (id === 'todos' || TEMAS.some((t) => t.id === id)) comecar(id);
  else if (h === 'temas') escolha();
  else inicio();
}

app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ir]');
  if (b) ir(b.dataset.ir);
});
window.addEventListener('hashchange', navegar);
navegar();

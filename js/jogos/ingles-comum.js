/* Peças comuns aos jogos de Inglês:
 *  - Vocabulário básico por temas (palavra em inglês, tradução em português e imagem)
 *  - Voz em inglês (opcional: ⚙️ Definições › Som › Voz em inglês)
 *  - Desenho das imagens (emoji, mancha de cor ou número com pintas)
 */
(function () {
  'use strict';
  const el = App.el;

  // Cada palavra: en (inglês), pt (português) e imagem: emoji (e), cor (c) ou número (n)
  const TEMAS = [
    { id: 'colours', nome: 'Colours', pt: 'Cores', icone: '🌈', cor: 'rosa', palavras: [
      { en: 'red', pt: 'vermelho', c: '#e63946' },
      { en: 'blue', pt: 'azul', c: '#2f6bff' },
      { en: 'yellow', pt: 'amarelo', c: '#ffd60a' },
      { en: 'green', pt: 'verde', c: '#2bb34a' },
      { en: 'orange', pt: 'cor de laranja', c: '#ff8c1a' },
      { en: 'pink', pt: 'cor-de-rosa', c: '#ff7eb6' },
      { en: 'purple', pt: 'roxo', c: '#8e44d9' },
      { en: 'brown', pt: 'castanho', c: '#8b5a2b' },
      { en: 'black', pt: 'preto', c: '#1d1d1f' },
      { en: 'white', pt: 'branco', c: '#ffffff' },
      { en: 'grey', pt: 'cinzento', c: '#9aa0a6' }
    ] },
    { id: 'numbers', nome: 'Numbers', pt: 'Números', icone: '🔢', cor: 'azul', palavras: [
      { en: 'one', pt: 'um', n: 1 }, { en: 'two', pt: 'dois', n: 2 }, { en: 'three', pt: 'três', n: 3 },
      { en: 'four', pt: 'quatro', n: 4 }, { en: 'five', pt: 'cinco', n: 5 }, { en: 'six', pt: 'seis', n: 6 },
      { en: 'seven', pt: 'sete', n: 7 }, { en: 'eight', pt: 'oito', n: 8 }, { en: 'nine', pt: 'nove', n: 9 },
      { en: 'ten', pt: 'dez', n: 10 }
    ] },
    { id: 'animals', nome: 'Animals', pt: 'Animais', icone: '🐶', cor: 'verde', palavras: [
      { en: 'cat', pt: 'gato', e: '🐱' }, { en: 'dog', pt: 'cão', e: '🐶' }, { en: 'bird', pt: 'pássaro', e: '🐦' },
      { en: 'fish', pt: 'peixe', e: '🐟' }, { en: 'cow', pt: 'vaca', e: '🐮' }, { en: 'pig', pt: 'porco', e: '🐷' },
      { en: 'horse', pt: 'cavalo', e: '🐴' }, { en: 'duck', pt: 'pato', e: '🦆' }, { en: 'frog', pt: 'sapo', e: '🐸' },
      { en: 'lion', pt: 'leão', e: '🦁' }, { en: 'monkey', pt: 'macaco', e: '🐵' }, { en: 'rabbit', pt: 'coelho', e: '🐰' },
      { en: 'mouse', pt: 'rato', e: '🐭' }, { en: 'sheep', pt: 'ovelha', e: '🐑' }, { en: 'elephant', pt: 'elefante', e: '🐘' },
      { en: 'bear', pt: 'urso', e: '🐻' }, { en: 'chicken', pt: 'galinha', e: '🐔' }, { en: 'snake', pt: 'cobra', e: '🐍' }
    ] },
    { id: 'food', nome: 'Food', pt: 'Comida', icone: '🍎', cor: 'laranja', palavras: [
      { en: 'apple', pt: 'maçã', e: '🍎' }, { en: 'banana', pt: 'banana', e: '🍌' }, { en: 'pear', pt: 'pera', e: '🍐' },
      { en: 'grapes', pt: 'uvas', e: '🍇' }, { en: 'strawberry', pt: 'morango', e: '🍓' }, { en: 'lemon', pt: 'limão', e: '🍋' },
      { en: 'carrot', pt: 'cenoura', e: '🥕' }, { en: 'bread', pt: 'pão', e: '🍞' }, { en: 'cheese', pt: 'queijo', e: '🧀' },
      { en: 'egg', pt: 'ovo', e: '🥚' }, { en: 'milk', pt: 'leite', e: '🥛' }, { en: 'cake', pt: 'bolo', e: '🎂' },
      { en: 'pizza', pt: 'piza', e: '🍕' }, { en: 'ice cream', pt: 'gelado', e: '🍦' }, { en: 'water', pt: 'água', e: '💧' }
    ] },
    { id: 'things', nome: 'Things', pt: 'Coisas', icone: '⚽', cor: 'roxo', palavras: [
      { en: 'ball', pt: 'bola', e: '⚽' }, { en: 'book', pt: 'livro', e: '📕' }, { en: 'car', pt: 'carro', e: '🚗' },
      { en: 'house', pt: 'casa', e: '🏠' }, { en: 'chair', pt: 'cadeira', e: '🪑' }, { en: 'bed', pt: 'cama', e: '🛏️' },
      { en: 'clock', pt: 'relógio', e: '⏰' }, { en: 'key', pt: 'chave', e: '🔑' }, { en: 'pencil', pt: 'lápis', e: '✏️' },
      { en: 'bag', pt: 'mochila', e: '🎒' }, { en: 'hat', pt: 'chapéu', e: '🎩' }, { en: 'shoe', pt: 'sapato', e: '👟' },
      { en: 'umbrella', pt: 'chapéu de chuva', e: '☂️' }, { en: 'sun', pt: 'sol', e: '☀️' }, { en: 'moon', pt: 'lua', e: '🌙' },
      { en: 'star', pt: 'estrela', e: '⭐' }, { en: 'tree', pt: 'árvore', e: '🌳' }, { en: 'flower', pt: 'flor', e: '🌸' }
    ] },
    { id: 'body', nome: 'My body', pt: 'O corpo', icone: '👋', cor: 'azul', palavras: [
      { en: 'eye', pt: 'olho', e: '👁️' }, { en: 'ear', pt: 'orelha', e: '👂' }, { en: 'nose', pt: 'nariz', e: '👃' },
      { en: 'mouth', pt: 'boca', e: '👄' }, { en: 'hand', pt: 'mão', e: '✋' }, { en: 'foot', pt: 'pé', e: '🦶' },
      { en: 'leg', pt: 'perna', e: '🦵' }, { en: 'arm', pt: 'braço', e: '💪' }, { en: 'tooth', pt: 'dente', e: '🦷' }
    ] }
  ];
  const MISTURA = { id: 'mix', nome: 'Mix', pt: 'Tudo misturado', icone: '🎲', cor: 'rosa', palavras: null };

  function palavrasDe(temaId) {
    const t = TEMAS.find(x => x.id === temaId);
    if (t) return t.palavras;
    return TEMAS.flatMap(x => x.palavras);
  }
  function temas(comMistura) {
    return comMistura === false ? TEMAS : TEMAS.concat([MISTURA]);
  }
  // Temas no formato do ecrã de níveis
  function niveisDeTemas(comMistura) {
    return temas(comMistura).map(t => ({ id: t.id, nome: t.nome, icone: t.icone, cor: t.cor, descricao: t.pt }));
  }

  // ===== Imagem de uma palavra =====
  function imagem(p, classe) {
    const n = el('span', { class: 'en-img ' + (classe || ''), 'aria-hidden': 'true' });
    if (p.c) {
      n.classList.add('en-img-cor');
      n.appendChild(el('span', { class: 'en-mancha' + (p.c === '#ffffff' ? ' clara' : '') }));
      n.firstChild.style.background = p.c;
    } else if (p.n) {
      n.classList.add('en-img-numero');
      n.appendChild(el('span', { class: 'en-digito', text: String(p.n) }));
      const pintas = el('span', { class: 'en-pintas' });
      for (let i = 0; i < p.n; i++) pintas.appendChild(el('i'));
      n.appendChild(pintas);
    } else {
      n.textContent = p.e;
    }
    return n;
  }

  // ===== Voz em inglês =====
  const TEM_VOZ = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  let vozEN = null;
  function escolherVoz() {
    if (!TEM_VOZ) return;
    const vozes = speechSynthesis.getVoices();
    vozEN = vozes.find(v => /^en[-_]GB/i.test(v.lang)) || vozes.find(v => /^en[-_]US/i.test(v.lang)) ||
      vozes.find(v => /^en/i.test(v.lang)) || null;
  }
  if (TEM_VOZ) {
    escolherVoz();
    if (speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', escolherVoz);
  }
  function vozLigada() {
    return TEM_VOZ && localStorage.getItem('voz-ingles') !== 'off';
  }
  function podeFalar() {
    return vozLigada() && localStorage.getItem('som') !== 'off';
  }
  let falarTimer = null;
  function dizer(texto) {
    try {
      const u = new SpeechSynthesisUtterance(texto);
      u.lang = vozEN ? vozEN.lang : 'en-GB';
      if (vozEN) u.voice = vozEN;
      u.rate = 0.8;
      if (window.Musica) Musica.baixar(1.5);
      speechSynthesis.speak(u);
    } catch (e) { /* sem voz, sem problema */ }
  }
  // Para não cortar as palavras: só cancela se estiver a falar e espera um pouco antes de falar outra vez
  function falar(texto) {
    if (!podeFalar()) return;
    clearTimeout(falarTimer);
    if (speechSynthesis.speaking || speechSynthesis.pending) {
      speechSynthesis.cancel();
      falarTimer = setTimeout(() => dizer(texto), 180);
    } else {
      dizer(texto);
    }
  }
  function calar() {
    clearTimeout(falarTimer);
    try { if (TEM_VOZ) speechSynthesis.cancel(); } catch (e) { /* ignorar */ }
  }
  function botaoOuvir(obterTexto, rotulo) {
    if (!podeFalar()) return null;
    return el('button', {
      class: 'en-ouvir', 'aria-label': rotulo || 'Ouvir em inglês', text: '🔈',
      onclick: () => falar(obterTexto())
    });
  }

  const ELOGIOS = ['Great!', 'Well done!', 'Super!', 'Excellent!', 'Fantastic!', 'Good job!', 'Yes!'];
  function elogio() { return ELOGIOS[Math.floor(Math.random() * ELOGIOS.length)]; }

  window.Ingles = {
    TEMAS, palavrasDe, temas, niveisDeTemas, imagem,
    TEM_VOZ, vozLigada, podeFalar, falar, calar, botaoOuvir, elogio
  };
})();

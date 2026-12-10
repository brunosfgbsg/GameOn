/* Português: peças comuns aos jogos de letras e palavras.
 *  - Letras permitidas (escolhidas por um adulto nas Definições, separador "Letras")
 *  - Lista de palavras com imagem e sílabas
 *  - Voz (diz letras e palavras em português de Portugal, quando o dispositivo tem voz)
 *  - Editor das letras para o ecrã de Definições
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;

  // ===== Letras =====
  const ALFABETO = 'abcdefghijklmnopqrstuvwxyz'.split('');
  const VOGAIS = 'aeiou'.split('');
  const CHAVE = { maiusculas: 'letras:maiusculas', minusculas: 'letras:minusculas' };

  // Nome das letras em português de Portugal (para a voz)
  const NOMES = {
    a: 'á', b: 'bê', c: 'cê', d: 'dê', e: 'é', f: 'éfe', g: 'guê', h: 'agá', i: 'i', j: 'jota',
    k: 'capa', l: 'éle', m: 'éme', n: 'éne', o: 'ó', p: 'pê', q: 'quê', r: 'érre', s: 'ésse',
    t: 'tê', u: 'u', v: 'vê', w: 'duplo vê', x: 'xis', y: 'ípsilon', z: 'zê'
  };

  // Devolve as letras permitidas (em minúsculas, por ordem) de 'maiusculas' ou 'minusculas'
  function permitidas(tipo) {
    const guardado = localStorage.getItem(CHAVE[tipo]);
    if (guardado === null) return ALFABETO.slice(); // por omissão: todas
    return ALFABETO.filter(l => guardado.includes(l));
  }
  function guardarPermitidas(tipo, lista) {
    localStorage.setItem(CHAVE[tipo], ALFABETO.filter(l => lista.includes(l)).join(''));
  }
  function escrever(texto, tipo) {
    return tipo === 'maiusculas' ? texto.toLocaleUpperCase('pt-PT') : texto.toLocaleLowerCase('pt-PT');
  }
  // Uma palavra só aparece se todas as suas letras estiverem permitidas nesse tipo de letra
  function palavraPermitida(palavra, tipo, lista) {
    const ok = lista || permitidas(tipo);
    return palavra.split('').every(l => ok.includes(l));
  }

  // ===== Palavras (sem acentos, para poderem ser montadas com as letras escolhidas) =====
  // [palavra, imagem, sílabas]
  const PALAVRAS = [
    ['abelha', '🐝', 'a-be-lha'], ['aranha', '🕷️', 'a-ra-nha'], ['banana', '🍌', 'ba-na-na'],
    ['barco', '⛵', 'bar-co'], ['bola', '⚽', 'bo-la'], ['bolo', '🎂', 'bo-lo'], ['bota', '👢', 'bo-ta'],
    ['carro', '🚗', 'car-ro'], ['casa', '🏠', 'ca-sa'], ['cavalo', '🐴', 'ca-va-lo'],
    ['cenoura', '🥕', 'ce-nou-ra'], ['chave', '🔑', 'cha-ve'], ['coelho', '🐰', 'co-e-lho'],
    ['dado', '🎲', 'da-do'], ['dente', '🦷', 'den-te'], ['elefante', '🐘', 'e-le-fan-te'],
    ['estrela', '⭐', 'es-tre-la'], ['fada', '🧚', 'fa-da'], ['flor', '🌸', 'flor'], ['foca', '🦭', 'fo-ca'],
    ['galo', '🐓', 'ga-lo'], ['gato', '🐱', 'ga-to'], ['gelado', '🍦', 'ge-la-do'], ['girafa', '🦒', 'gi-ra-fa'],
    ['hotel', '🏨', 'ho-tel'], ['ilha', '🏝️', 'i-lha'], ['joaninha', '🐞', 'jo-a-ni-nha'],
    ['kiwi', '🥝', 'ki-wi'], ['koala', '🐨', 'ko-a-la'], ['leite', '🥛', 'lei-te'], ['lobo', '🐺', 'lo-bo'],
    ['lua', '🌙', 'lu-a'], ['macaco', '🐵', 'ma-ca-co'], ['mala', '👜', 'ma-la'], ['mar', '🌊', 'mar'],
    ['mel', '🍯', 'mel'], ['milho', '🌽', 'mi-lho'], ['morango', '🍓', 'mo-ran-go'], ['mota', '🏍️', 'mo-ta'],
    ['nariz', '👃', 'na-riz'], ['neve', '❄️', 'ne-ve'], ['nuvem', '☁️', 'nu-vem'], ['olho', '👁️', 'o-lho'],
    ['ovelha', '🐑', 'o-ve-lha'], ['ovo', '🥚', 'o-vo'], ['pato', '🦆', 'pa-to'], ['peixe', '🐟', 'pei-xe'],
    ['pera', '🍐', 'pe-ra'], ['pinguim', '🐧', 'pin-guim'], ['pipoca', '🍿', 'pi-po-ca'], ['pizza', '🍕', 'piz-za'],
    ['polvo', '🐙', 'pol-vo'], ['porco', '🐷', 'por-co'], ['queijo', '🧀', 'quei-jo'], ['rato', '🐭', 'ra-to'],
    ['rosa', '🌹', 'ro-sa'], ['sapato', '👞', 'sa-pa-to'], ['sapo', '🐸', 'sa-po'], ['sino', '🔔', 'si-no'],
    ['sol', '☀️', 'sol'], ['tartaruga', '🐢', 'tar-ta-ru-ga'], ['tigre', '🐯', 'ti-gre'], ['tomate', '🍅', 'to-ma-te'],
    ['urso', '🐻', 'ur-so'], ['uva', '🍇', 'u-va'], ['vaca', '🐮', 'va-ca'], ['vela', '🕯️', 've-la'],
    ['violino', '🎻', 'vi-o-li-no'], ['xadrez', '♟️', 'xa-drez'], ['zebra', '🦓', 'ze-bra']
  ].map(([palavra, imagem, silabas]) => ({ palavra, imagem, silabas: silabas.split('-') }));

  // ===== Voz =====
  let vozPT = null;
  function escolherVoz() {
    if (!('speechSynthesis' in window)) return;
    const vozes = speechSynthesis.getVoices();
    vozPT = vozes.find(v => /^pt[-_]PT/i.test(v.lang)) || null;
  }
  if ('speechSynthesis' in window) {
    escolherVoz();
    speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', escolherVoz);
  }
  function falar(texto) {
    if (localStorage.getItem('som') === 'off' || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(texto);
      u.lang = 'pt-PT';
      if (vozPT) u.voice = vozPT;
      u.rate = 0.85;
      speechSynthesis.speak(u);
    } catch (e) { /* sem voz, sem problema */ }
  }
  function falarLetra(l) { falar(NOMES[l.toLowerCase()] || l); }
  function calar() { try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { /* ignorar */ } }

  function botaoOuvir(aoTocar, rotulo) {
    return el('button', {
      class: 'pt-ouvir', 'aria-label': rotulo || 'Ouvir', text: '🔈',
      onclick: () => aoTocar()
    });
  }

  // Aviso quando não há letras suficientes para um jogo
  function semLetras(ecra, texto, aoVoltar) {
    ecra.replaceChildren(el('div', { class: 'final' }, [
      el('div', { class: 'final-estrelas', 'aria-hidden': 'true', text: '🔤' }),
      el('h2', { class: 'final-titulo', text: 'Faltam letras!' }),
      el('p', { class: 'final-texto', text: texto + ' Pede a um adulto para escolher mais letras em ⚙️ Definições › Letras.' }),
      el('div', { class: 'final-botoes' }, [
        el('button', { class: 'btn-grande cor-azul', onclick: aoVoltar, text: '🏠 Escolher' })
      ])
    ]));
  }

  // ===== Arrastar (dedo ou rato) =====
  // opcoes: { podeArrastar(), aoTocar(), aoLargar(x, y), seletorAlvo }
  function prepararArrasto(b, opcoes) {
    let inicio = null;
    let fantasma = null;
    let desvio = null;
    const seletor = opcoes.seletorAlvo;
    const limparAlvos = () => document.querySelectorAll(seletor + '.alvo').forEach(l => l.classList.remove('alvo'));

    b.addEventListener('pointerdown', e => {
      if (e.button > 0 || !opcoes.podeArrastar()) return;
      inicio = { x: e.clientX, y: e.clientY, id: e.pointerId };
      try { b.setPointerCapture(e.pointerId); } catch (err) { /* ignorar */ }
    });
    b.addEventListener('pointermove', e => {
      if (!inicio || e.pointerId !== inicio.id) return;
      if (!fantasma && Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > 8) {
        const r = b.getBoundingClientRect();
        desvio = { x: inicio.x - r.left, y: inicio.y - r.top };
        fantasma = b.cloneNode(true);
        fantasma.classList.add('pt-fantasma');
        fantasma.style.width = r.width + 'px';
        fantasma.style.height = r.height + 'px';
        document.body.appendChild(fantasma);
        b.classList.add('a-arrastar');
      }
      if (fantasma) {
        fantasma.style.transform = 'translate(' + (e.clientX - desvio.x) + 'px,' + (e.clientY - desvio.y) + 'px) rotate(-4deg) scale(1.08)';
        limparAlvos();
        const sob = document.elementFromPoint(e.clientX, e.clientY);
        const alvo = sob && sob.closest(seletor);
        if (alvo) alvo.classList.add('alvo');
      }
    });
    function fim(e, cancelado) {
      if (!inicio || e.pointerId !== inicio.id) return;
      const arrastou = !!fantasma;
      if (fantasma) { fantasma.remove(); fantasma = null; }
      inicio = null;
      limparAlvos();
      b.classList.remove('a-arrastar');
      if (cancelado) return;
      if (arrastou) opcoes.aoLargar(e.clientX, e.clientY);
      else opcoes.aoTocar();
    }
    b.addEventListener('pointerup', e => fim(e, false));
    b.addEventListener('pointercancel', e => fim(e, true));
    b.addEventListener('click', e => { if (e.detail === 0) opcoes.aoTocar(); }); // teclado / leitor de ecrã
  }
  function limparFantasmas() { document.querySelectorAll('.pt-fantasma').forEach(f => f.remove()); }

  function elogio() { return ['Boa!', 'Muito bem!', 'Certo!', 'Isso mesmo!', 'Excelente!', 'Fantástico!'][C.aleatorio(0, 5)]; }

  // ===== Editor de letras (Definições › Letras) =====
  function editorLetras() {
    const estado = { maiusculas: permitidas('maiusculas'), minusculas: permitidas('minusculas') };
    const resumo = el('p', { class: 'def-estado', 'aria-live': 'polite' });

    function atualizarResumo() {
      const M = estado.maiusculas.length;
      const m = estado.minusculas.length;
      const pal = PALAVRAS.filter(p => palavraPermitida(p.palavra, 'maiusculas', estado.maiusculas) || palavraPermitida(p.palavra, 'minusculas', estado.minusculas)).length;
      resumo.textContent = M + ' maiúsculas e ' + m + ' minúsculas escolhidas. ' + pal + ' de ' + PALAVRAS.length + ' palavras podem aparecer.';
      resumo.className = 'def-estado' + (M + m < 2 ? ' erro' : '');
    }

    function grupo(tipo, titulo) {
      const grelha = el('div', { class: 'def-letras', role: 'group', 'aria-label': titulo });
      function desenhar() {
        grelha.replaceChildren(...ALFABETO.map(l => {
          const ativa = estado[tipo].includes(l);
          return el('button', {
            class: 'def-letra' + (ativa ? ' ativa' : ''),
            'aria-pressed': ativa ? 'true' : 'false',
            'aria-label': escrever(l, tipo) + (ativa ? ', escolhida' : ', não escolhida'),
            text: escrever(l, tipo),
            onclick: () => {
              estado[tipo] = ativa ? estado[tipo].filter(x => x !== l) : estado[tipo].concat(l);
              mudar();
            }
          });
        }));
      }
      function definir(lista) { estado[tipo] = lista.slice(); mudar(); }
      function mudar() { guardarPermitidas(tipo, estado[tipo]); desenhar(); atualizarResumo(); }
      desenhar();
      const atalho = (texto, acao) => el('button', { class: 'def-atalho', text: texto, onclick: acao });
      const copiar = tipo === 'minusculas'
        ? atalho('= Maiúsculas', () => definir(estado.maiusculas))
        : atalho('= Minúsculas', () => definir(estado.minusculas));
      return {
        refrescar: desenhar,
        el: el('section', { class: 'def-cartao' }, [
          el('h2', { text: titulo }),
          grelha,
          el('div', { class: 'def-atalhos' }, [
            atalho('Todas', () => definir(ALFABETO)),
            atalho('Nenhuma', () => definir([])),
            atalho('Só vogais', () => definir(VOGAIS)),
            copiar
          ])
        ])
      };
    }

    const gM = grupo('maiusculas', 'Letras maiúsculas');
    const gm = grupo('minusculas', 'Letras minúsculas');
    atualizarResumo();
    return el('div', { class: 'definicoes' }, [
      el('section', { class: 'def-cartao' }, [
        el('h2', { text: 'Letras nos jogos de Português' }),
        el('p', { class: 'def-estado', text: 'Toca nas letras para as ligar ou desligar. Só as letras escolhidas aparecem nos jogos, e só aparecem palavras feitas com essas letras.' }),
        resumo
      ]),
      gM.el,
      gm.el
    ]);
  }

  window.Portugues = {
    ALFABETO, VOGAIS, NOMES, PALAVRAS,
    permitidas, escrever, palavraPermitida,
    falar, falarLetra, calar, botaoOuvir, semLetras,
    prepararArrasto, limparFantasmas, elogio, editorLetras
  };
})();

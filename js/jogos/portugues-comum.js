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
  // Letra sem acento: 'ã' → 'a', 'ç' → 'c'
  function base(l) {
    return l.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function temAcento(l) { return base(l) !== l.toLowerCase(); }
  // Uma palavra só aparece se todas as suas letras estiverem permitidas nesse tipo de letra
  function palavraPermitida(palavra, tipo, lista) {
    const ok = lista || permitidas(tipo);
    return palavra.split('').every(l => ok.includes(base(l)));
  }

  // ===== Palavras =====
  // 'palavra imagem sílabas' (imagem '-' = sem imagem: o jogo mostra a palavra escrita como modelo).
  // As letras com acento (á, ã, ç…) contam como a letra simples (a, c) nas letras escolhidas.
  const PALAVRAS = [
    'pai 👨 pai', 'mãe 👩 mãe', 'tio 🧔 ti-o', 'tia 👩‍🦰 ti-a', 'avó 👵 a-vó', 'avô 👴 a-vô',
    'bebé 👶 be-bé', 'pé 🦶 pé', 'pão 🍞 pão', 'pato 🦆 pa-to', 'pata 🐾 pa-ta', 'pote 🫙 po-te',
    'papa 🥣 pa-pa', 'pau 🪵 pau', 'pia 🚰 pi-a', 'oito 8️⃣ oi-to', 'aipo 🥬 ai-po', 'teia 🕸️ tei-a',
    'eu 🙋 eu', 'iate 🛥️ i-a-te', 'ioiô 🪀 i-o-iô', 'água 💧 á-gua', 'ave 🐦 a-ve', 'olá 👋 o-lá',
    'osso 🦴 os-so', 'ouro 🥇 ou-ro', 'ovo 🥚 o-vo', 'uva 🍇 u-va', 'urso 🐻 ur-so', 'um 1️⃣ um',
    'dois 2️⃣ dois', 'três 3️⃣ três', 'quatro 4️⃣ qua-tro', 'cinco 5️⃣ cin-co', 'seis 6️⃣ seis', 'sete 7️⃣ se-te',
    'nove 9️⃣ no-ve', 'dez 🔟 dez', 'zero 0️⃣ ze-ro', 'abelha 🐝 a-be-lha', 'aranha 🕷️ a-ra-nha', 'avião ✈️ a-vi-ão',
    'árvore 🌳 ár-vo-re', 'anel 💍 a-nel', 'alho 🧄 a-lho', 'abóbora 🎃 a-bó-bo-ra', 'ananás 🍍 a-na-nás', 'azeitona 🫒 a-zei-to-na',
    'banana 🍌 ba-na-na', 'barco ⛵ bar-co', 'bola ⚽ bo-la', 'bolo 🎂 bo-lo', 'bota 👢 bo-ta', 'boca 👄 bo-ca',
    'balão 🎈 ba-lão', 'baleia 🐋 ba-lei-a', 'bicicleta 🚲 bi-ci-cle-ta', 'borboleta 🦋 bor-bo-le-ta', 'bruxa 🧙 bru-xa', 'carro 🚗 car-ro',
    'casa 🏠 ca-sa', 'cavalo 🐴 ca-va-lo', 'cenoura 🥕 ce-nou-ra', 'chave 🔑 cha-ve', 'coelho 🐰 co-e-lho', 'cão 🐶 cão',
    'cama 🛏️ ca-ma', 'cobra 🐍 co-bra', 'coração ❤️ co-ra-ção', 'castelo 🏰 cas-te-lo', 'camelo 🐫 ca-me-lo', 'cereja 🍒 ce-re-ja',
    'chapéu 🎩 cha-péu', 'chuva 🌧️ chu-va', 'comboio 🚂 com-boi-o', 'copo 🥤 co-po', 'dado 🎲 da-do', 'dedo ☝️ de-do',
    'dente 🦷 den-te', 'doce 🍬 do-ce', 'dragão 🐉 dra-gão', 'dinossauro 🦕 di-nos-sau-ro', 'elefante 🐘 e-le-fan-te', 'estrela ⭐ es-tre-la',
    'fada 🧚 fa-da', 'flor 🌸 flor', 'foca 🦭 fo-ca', 'fogo 🔥 fo-go', 'fita 🎀 fi-ta', 'fumo 💨 fu-mo',
    'formiga 🐜 for-mi-ga', 'galo 🐓 ga-lo', 'gato 🐱 ga-to', 'gelado 🍦 ge-la-do', 'gelo 🧊 ge-lo', 'girafa 🦒 gi-ra-fa',
    'guitarra 🎸 gui-tar-ra', 'golfinho 🐬 gol-fi-nho', 'hotel 🏨 ho-tel', 'hipopótamo 🦛 hi-po-pó-ta-mo', 'igreja ⛪ i-gre-ja', 'ilha 🏝️ i-lha',
    'joaninha 🐞 jo-a-ni-nha', 'jogo 🎮 jo-go', 'joia 💎 joi-a', 'kiwi 🥝 ki-wi', 'koala 🐨 ko-a-la', 'leite 🥛 lei-te',
    'lobo 🐺 lo-bo', 'lua 🌙 lu-a', 'leão 🦁 le-ão', 'lápis ✏️ lá-pis', 'limão 🍋 li-mão', 'lagarta 🐛 la-gar-ta',
    'lata 🥫 la-ta', 'maçã 🍎 ma-çã', 'macaco 🐵 ma-ca-co', 'mala 👜 ma-la', 'mão ✋ mão', 'mapa 🗺️ ma-pa',
    'mar 🌊 mar', 'mel 🍯 mel', 'meia 🧦 mei-a', 'milho 🌽 mi-lho', 'mochila 🎒 mo-chi-la', 'morango 🍓 mo-ran-go',
    'mota 🏍️ mo-ta', 'nariz 👃 na-riz', 'navio 🚢 na-vi-o', 'neve ❄️ ne-ve', 'noite 🌃 noi-te', 'nota 🎵 no-ta',
    'nuvem ☁️ nu-vem', 'olho 👁️ o-lho', 'orelha 👂 o-re-lha', 'ovelha 🐑 o-ve-lha', 'palhaço 🤡 pa-lha-ço', 'panda 🐼 pan-da',
    'peixe 🐟 pei-xe', 'pena 🪶 pe-na', 'pera 🍐 pe-ra', 'pinguim 🐧 pin-guim', 'pipoca 🍿 pi-po-ca', 'pizza 🍕 piz-za',
    'polvo 🐙 pol-vo', 'porco 🐷 por-co', 'queijo 🧀 quei-jo', 'rato 🐭 ra-to', 'rei 🤴 rei', 'rainha 👸 ra-i-nha',
    'relógio ⌚ re-ló-gio', 'robô 🤖 ro-bô', 'rosa 🌹 ro-sa', 'saia 👗 sai-a', 'sal 🧂 sal', 'sapato 👞 sa-pa-to',
    'sapo 🐸 sa-po', 'sino 🔔 si-no', 'sol ☀️ sol', 'sopa 🍲 so-pa', 'sumo 🧃 su-mo', 'tambor 🥁 tam-bor',
    'tartaruga 🐢 tar-ta-ru-ga', 'telefone ☎️ te-le-fo-ne', 'tenda ⛺ ten-da', 'tigre 🐯 ti-gre', 'tomate 🍅 to-ma-te', 'touro 🐂 tou-ro',
    'tubarão 🦈 tu-ba-rão', 'vaca 🐮 va-ca', 'vaso 🏺 va-so', 'vela 🕯️ ve-la', 'violino 🎻 vi-o-li-no', 'vulcão 🌋 vul-cão',
    'xadrez ♟️ xa-drez', 'zebra 🦓 ze-bra', 'tapete - ta-pe-te', 'apito - a-pi-to', 'peito - pei-to', 'topo - to-po',
    'tapa - ta-pa', 'poupa - pou-pa', 'pipa - pi-pa', 'teu - teu', 'tua - tu-a', 'tutu - tu-tu',
    'pateta - pa-te-ta', 'mamã - ma-mã', 'papá - pa-pá', 'mimo - mi-mo', 'amigo - a-mi-go', 'meu - meu',
    'dia - di-a', 'mesa - me-sa', 'sala - sa-la', 'rua - ru-a', 'roda - ro-da', 'lago - la-go',
    'lama - la-ma', 'fio - fi-o', 'nada - na-da', 'neto - ne-to', 'tudo - tu-do', 'vida - vi-da',
    'uma - u-ma', 'ele - e-le', 'ela - e-la', 'gema - ge-ma', 'leve - le-ve', 'tela - te-la',
    'pulo - pu-lo', 'bule - bu-le', 'lima - li-ma', 'dedal - de-dal'
  ].map(linha => {
    const [palavra, imagem, silabas] = linha.split(' ');
    return { palavra, imagem: imagem === '-' ? '' : imagem, silabas: silabas.split('-') };
  });

  // Prefere palavras com imagem; só junta as que não têm imagem se houver poucas (lista de { p, ... })
  function preferirImagens(lista, minimo) {
    const comImagem = lista.filter(x => x.p.imagem);
    return comImagem.length >= (minimo || 8) ? comImagem : lista;
  }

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
  // Voz desligada a pedido do Bruno (cortava as letras e as palavras). Pôr true para voltar a ligar.
  const VOZ_LIGADA = false;
  function falar(texto) {
    if (!VOZ_LIGADA) return;
    if (localStorage.getItem('som') === 'off' || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(texto);
      u.lang = 'pt-PT';
      if (vozPT) u.voice = vozPT;
      u.rate = 0.85;
      if (window.Musica) Musica.baixar(Math.max(1.5, texto.length * 0.15));
      speechSynthesis.speak(u);
    } catch (e) { /* sem voz, sem problema */ }
  }
  function falarLetra(l) { falar(temAcento(l) ? l.toLowerCase() : (NOMES[base(l)] || l)); }
  function calar() { try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { /* ignorar */ } }

  function botaoOuvir(aoTocar, rotulo) {
    if (!VOZ_LIGADA) return null;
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
        el('p', { class: 'def-estado', text: 'Toca nas letras para as ligar ou desligar. Só as letras escolhidas aparecem nos jogos, e só aparecem palavras feitas com essas letras. As letras com acento (á, ã, ê, ç…) contam como a letra simples.' }),
        resumo
      ]),
      gM.el,
      gm.el
    ]);
  }

  // ===== Tipo de letra: "computador" (imprensa) ou manuscrita =====
  // A manuscrita é a Playwrite Portugal (letra escolar portuguesa, licença OFL, em fonts/).
  function estiloLetra() { return localStorage.getItem('letras:estilo') === 'manuscrita' ? 'manuscrita' : 'computador'; }
  function aplicarEstilo() {
    const manuscrita = estiloLetra() === 'manuscrita';
    document.body.classList.toggle('letra-manuscrita', manuscrita);
    // Carregar já a letra, para o Caminho das Letras (desenhado em canvas) a poder usar
    if (manuscrita && document.fonts && document.fonts.load) document.fonts.load('40px "Manuscrita PT"').catch(() => {});
  }
  function definirEstilo(id) { localStorage.setItem('letras:estilo', id); aplicarEstilo(); }
  aplicarEstilo();

  App.registarExtraCategoria('portugues', () => {
    const caixa = el('div', { class: 'pt-estilo', role: 'radiogroup', 'aria-label': 'Tipo de letra' });
    function desenhar() {
      caixa.replaceChildren(
        el('span', { class: 'pt-estilo-titulo', text: 'Letra:' }),
        ...[['computador', 'Computador'], ['manuscrita', 'Manuscrita']].map(([id, nome]) => el('button', {
          class: 'pt-estilo-opcao ' + id + (estiloLetra() === id ? ' ativa' : ''),
          role: 'radio',
          'aria-checked': estiloLetra() === id ? 'true' : 'false',
          onclick: () => {
            definirEstilo(id);
            C.som('toque');
            desenhar();
          }
        }, [
          el('span', { class: 'pt-estilo-amostra', 'aria-hidden': 'true', text: 'Aa' }),
          el('span', { class: 'pt-estilo-nome', text: nome })
        ]))
      );
    }
    desenhar();
    return caixa;
  });

  window.Portugues = {
    estiloLetra, definirEstilo, VOZ_LIGADA,
    ALFABETO, VOGAIS, NOMES, PALAVRAS,
    permitidas, escrever, palavraPermitida, base, temAcento, preferirImagens,
    falar, falarLetra, calar, botaoOuvir, semLetras,
    prepararArrasto, limparFantasmas, elogio, editorLetras
  };
})();

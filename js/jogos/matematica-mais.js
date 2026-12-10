/* Mais jogos de Matemática: Contar, Números até 100, Tabuada, Horas e Formas.
 * Usam o motor MatQuiz (js/jogos/mat-quiz.js).
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const Q = MatQuiz;
  const OBJETOS = ['🍎', '⭐', '🐟', '🌸', '🚗', '🍓', '🎈', '🐞', '🐥', '⚽', '🍪', '🦋', '🐸', '🍌'];
  const SVG = 'http://www.w3.org/2000/svg';

  function svg(tag, attrs, filhos) {
    const n = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v);
    (filhos || []).forEach(f => n.appendChild(f));
    return n;
  }
  const emojiAleatorio = () => OBJETOS[C.aleatorio(0, OBJETOS.length - 1)];
  const pergunta = texto => el('p', { class: 'pergunta-quiz', text: texto });

  // ======================= CONTAR =======================
  Q.criarJogo({
    id: 'contar', nome: 'Contar', icone: '🧮', cor: 'laranja', descricao: 'Quantos são?',
    texto: 'Até quanto queres contar?',
    niveis: [
      { id: 'ate-5', nome: 'Até 5', icone: '🖐️', cor: 'verde', max: 5, min: 1 },
      { id: 'ate-10', nome: 'Até 10', icone: '🔟', cor: 'azul', max: 10, min: 3 },
      { id: 'ate-20', nome: 'Até 20', icone: '🧮', cor: 'roxo', max: 20, min: 8 }
    ],
    gerar(nivel) {
      const n = C.aleatorio(nivel.min, nivel.max);
      const e = emojiAleatorio();
      const caixa = el('div', { class: 'objetos-contar' + (n > 10 ? ' muitos' : ''), 'aria-hidden': 'true' });
      for (let i = 0; i < n; i++) {
        const s = el('span', { text: e });
        s.style.transform = 'rotate(' + C.aleatorio(-15, 15) + 'deg) translateY(' + C.aleatorio(-6, 6) + 'px)';
        caixa.appendChild(s);
      }
      return {
        mostrar: el('div', {}, [pergunta('Quantos ' + e + ' há?'), caixa]),
        aria: 'Quantos objetos há?',
        resposta: n,
        opcoes: Q.opcoesPerto(n, 4, 1, nivel.max + 2, nivel.max > 10 ? 3 : 2),
        chaveUnica: String(n)
      };
    }
  });

  // ======================= NÚMEROS ATÉ 100 =======================
  function blocosDezenas(n) {
    const d = Math.floor(n / 10), u = n % 10;
    const caixa = el('div', { class: 'blocos', 'aria-hidden': 'true' });
    for (let i = 0; i < d; i++) {
      const barra = el('div', { class: 'bloco-dezena' });
      for (let j = 0; j < 10; j++) barra.appendChild(el('span'));
      caixa.appendChild(barra);
    }
    const unidades = el('div', { class: 'blocos-unidades' });
    for (let i = 0; i < u; i++) unidades.appendChild(el('span', { class: 'bloco-unidade' }));
    caixa.appendChild(unidades);
    return caixa;
  }

  Q.criarJogo({
    id: 'numeros100', nome: 'Números até 100', icone: '💯', cor: 'verde', descricao: 'Dezenas e unidades',
    texto: 'O que queres treinar?',
    niveis: [
      { id: 'antes-depois', nome: 'Antes e depois', icone: '↔️', cor: 'azul', descricao: 'Que número vem a seguir?' },
      { id: 'maior-menor', nome: 'Maior ou menor', icone: '⚖️', cor: 'laranja', descricao: 'Qual é o maior?' },
      { id: 'dezenas', nome: 'Dezenas e unidades', icone: '🧱', cor: 'roxo', descricao: 'Conta os blocos' }
    ],
    gerar(nivel) {
      if (nivel.id === 'antes-depois') {
        const depois = Math.random() < 0.6;
        const n = depois ? C.aleatorio(1, 98) : C.aleatorio(2, 99);
        const r = depois ? n + 1 : n - 1;
        const linha = el('div', { class: 'linha-numeros' }, depois
          ? [el('span', { class: 'num-caixa', text: String(n) }), el('span', { class: 'num-caixa incognita-caixa', text: '?' })]
          : [el('span', { class: 'num-caixa incognita-caixa', text: '?' }), el('span', { class: 'num-caixa', text: String(n) })]);
        return {
          mostrar: el('div', {}, [pergunta(depois ? 'Que número vem depois do ' + n + '?' : 'Que número vem antes do ' + n + '?'), linha]),
          aria: depois ? 'Que número vem depois do ' + n : 'Que número vem antes do ' + n,
          resposta: r, opcoes: null, chaveUnica: n + (depois ? '+' : '-')
        };
      }
      if (nivel.id === 'maior-menor') {
        const maior = Math.random() < 0.5;
        let a = C.aleatorio(10, 99), b;
        do { b = Math.random() < 0.5 ? C.aleatorio(10, 99) : (a % 10) * 10 + Math.floor(a / 10); } while (b === a || b < 10);
        return {
          mostrar: el('div', {}, [pergunta(maior ? 'Qual é o MAIOR?' : 'Qual é o MENOR?')]),
          aria: maior ? 'Qual é o maior?' : 'Qual é o menor?',
          resposta: maior ? Math.max(a, b) : Math.min(a, b),
          opcoes: [a, b], chaveUnica: a + ',' + b
        };
      }
      const n = C.aleatorio(11, 99);
      return {
        mostrar: el('div', {}, [pergunta('Que número é este?'), blocosDezenas(n),
          el('p', { class: 'legenda-blocos', text: 'Cada barra vale 10, cada quadrado vale 1' })]),
        aria: Math.floor(n / 10) + ' dezenas e ' + (n % 10) + ' unidades. Que número é?',
        resposta: n, opcoes: null, chaveUnica: String(n)
      };
    }
  });

  // ======================= TABUADA =======================
  function grupos(a, b) {
    const e = emojiAleatorio();
    const caixa = el('div', { class: 'grupos-tabuada', 'aria-hidden': 'true' });
    for (let i = 0; i < a; i++) {
      const g = el('div', { class: 'grupo-tabuada' });
      for (let j = 0; j < b; j++) g.appendChild(el('span', { text: e }));
      caixa.appendChild(g);
    }
    return caixa;
  }

  Q.criarJogo({
    id: 'tabuada', nome: 'Tabuada', icone: '✖️', cor: 'rosa', descricao: 'Multiplicar',
    texto: 'Que tabuada queres treinar?',
    niveis: [
      { id: 't2', nome: 'Tabuada do 2', icone: '2️⃣', cor: 'verde', tabuadas: [2] },
      { id: 't3', nome: 'Tabuada do 3', icone: '3️⃣', cor: 'azul', tabuadas: [3] },
      { id: 't4', nome: 'Tabuada do 4', icone: '4️⃣', cor: 'laranja', tabuadas: [4] },
      { id: 't5', nome: 'Tabuada do 5', icone: '5️⃣', cor: 'rosa', tabuadas: [5] },
      { id: 't10', nome: 'Tabuada do 10', icone: '🔟', cor: 'roxo', tabuadas: [10] },
      { id: 'mist', nome: 'Misturada', icone: '🔀', cor: 'azul', tabuadas: [2, 3, 4, 5, 10] }
    ],
    gerar(nivel) {
      const t = nivel.tabuadas[C.aleatorio(0, nivel.tabuadas.length - 1)];
      const x = C.aleatorio(1, 10);
      const conta = el('div', { class: 'conta' }, [
        el('span', { text: String(x) }), el('span', { class: 'op', text: '×' }), el('span', { text: String(t) }),
        el('span', { class: 'op', text: '=' }), el('span', { class: 'incognita', text: '?' })
      ]);
      const partes = [conta];
      // ajuda visual: x grupos de t (só quando cabe no ecrã)
      if (x * t <= 30) partes.push(grupos(x, t));
      else partes.push(el('p', { class: 'legenda-blocos', text: x + ' vezes o ' + t }));
      return {
        mostrar: el('div', {}, partes),
        aria: x + ' vezes ' + t + ' igual a quanto?',
        resposta: x * t, opcoes: null, chaveUnica: x + 'x' + t,
        aoAcertar() { const i = conta.querySelector('.incognita'); i.textContent = String(x * t); i.classList.add('resolvida'); }
      };
    }
  });

  // ======================= HORAS =======================
  function relogio(h, m) {
    const s = svg('svg', { viewBox: '0 0 200 200', class: 'relogio', 'aria-hidden': 'true' });
    s.appendChild(svg('circle', { cx: 100, cy: 100, r: 94, fill: '#fff', stroke: '#4f7cff', 'stroke-width': 8 }));
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const t = svg('text', { x: 100 + Math.sin(a) * 72, y: 100 - Math.cos(a) * 72 + 8, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 800, fill: '#2b2d42' });
      t.textContent = String(i);
      s.appendChild(t);
    }
    for (let i = 0; i < 60; i++) {
      if (i % 5 === 0) continue;
      const a = (i / 60) * Math.PI * 2;
      s.appendChild(svg('line', { x1: 100 + Math.sin(a) * 86, y1: 100 - Math.cos(a) * 86, x2: 100 + Math.sin(a) * 82, y2: 100 - Math.cos(a) * 82, stroke: '#bbb', 'stroke-width': 2 }));
    }
    const angH = ((h % 12) + m / 60) * 30, angM = m * 6;
    s.appendChild(svg('line', { x1: 100, y1: 100, x2: 100, y2: 52, stroke: '#2b2d42', 'stroke-width': 10, 'stroke-linecap': 'round', transform: 'rotate(' + angH + ' 100 100)' }));
    s.appendChild(svg('line', { x1: 100, y1: 100, x2: 100, y2: 30, stroke: '#ff5d8f', 'stroke-width': 6, 'stroke-linecap': 'round', transform: 'rotate(' + angM + ' 100 100)' }));
    s.appendChild(svg('circle', { cx: 100, cy: 100, r: 7, fill: '#2b2d42' }));
    return s;
  }

  function nomeHora(h) { return h === 1 ? '1 hora' : h + ' horas'; }
  function textoHora(h, m) {
    const seg = h === 12 ? 1 : h + 1;
    if (m === 0) return nomeHora(h);
    if (m === 30) return h + ' e meia';
    if (m === 15) return h + ' e um quarto';
    if (m === 45) return 'um quarto para as ' + seg;
    return h + ':' + String(m).padStart(2, '0');
  }

  Q.criarJogo({
    id: 'horas', nome: 'Horas', icone: '🕒', cor: 'azul', descricao: 'Lê o relógio',
    texto: 'Que horas queres aprender?',
    niveis: [
      { id: 'certas', nome: 'Horas certas', icone: '🕐', cor: 'verde', minutos: [0], descricao: 'Ex.: 3 horas' },
      { id: 'meias', nome: 'E meia', icone: '🕜', cor: 'azul', minutos: [0, 30], descricao: 'Ex.: 3 e meia' },
      { id: 'quartos', nome: 'Quartos', icone: '🕞', cor: 'laranja', minutos: [0, 15, 30, 45], descricao: 'Ex.: 3 e um quarto' }
    ],
    perguntas: 8,
    gerar(nivel) {
      const h = C.aleatorio(1, 12);
      const m = nivel.minutos[C.aleatorio(0, nivel.minutos.length - 1)];
      const certa = textoHora(h, m);
      const s = new Set([certa]);
      // distratores: mesma hora com outros minutos, ou horas vizinhas
      let tentativas = 0;
      while (s.size < 4 && tentativas++ < 100) {
        const h2 = Math.random() < 0.5 ? h : ((h + C.aleatorio(-2, 2) + 11) % 12) + 1;
        const m2 = nivel.minutos[C.aleatorio(0, nivel.minutos.length - 1)];
        s.add(textoHora(h2, m2));
        if (nivel.minutos.length === 1 && s.size < 4) s.add(nomeHora(((h + s.size * 3) % 12) + 1));
      }
      return {
        mostrar: el('div', {}, [pergunta('Que horas são?'), relogio(h, m)]),
        aria: 'Que horas mostra o relógio?',
        resposta: certa, opcoes: C.baralhar(Array.from(s)), chaveUnica: certa
      };
    }
  });

  // ======================= FORMAS =======================
  const CORES = ['#4f7cff', '#2ec4a0', '#ff9f1c', '#ff5d8f', '#9b5de5', '#ffd23f'];
  function poligono(lados, r, rot) {
    const pts = [];
    for (let i = 0; i < lados; i++) {
      const a = rot + (i / lados) * Math.PI * 2 - Math.PI / 2;
      pts.push((50 + Math.cos(a) * r).toFixed(1) + ',' + (50 + Math.sin(a) * r).toFixed(1));
    }
    return svg('polygon', { points: pts.join(' ') });
  }
  const FORMAS = {
    'círculo': { lados: 0, desenhar: () => svg('circle', { cx: 50, cy: 50, r: 40 }) },
    'quadrado': { lados: 4, desenhar: () => svg('rect', { x: 14, y: 14, width: 72, height: 72, rx: 3 }) },
    'retângulo': { lados: 4, desenhar: () => svg('rect', { x: 6, y: 26, width: 88, height: 48, rx: 3 }) },
    'triângulo': { lados: 3, desenhar: () => poligono(3, 44, 0) },
    'losango': { lados: 4, desenhar: () => svg('polygon', { points: '50,6 82,50 50,94 18,50' }) },
    'pentágono': { lados: 5, desenhar: () => poligono(5, 42, 0) },
    'hexágono': { lados: 6, desenhar: () => poligono(6, 42, Math.PI / 6) },
    'oval': { lados: 0, desenhar: () => svg('ellipse', { cx: 50, cy: 50, rx: 44, ry: 28 }) }
  };
  const BASICAS = ['círculo', 'quadrado', 'retângulo', 'triângulo'];
  const TODAS = Object.keys(FORMAS);

  function desenhoForma(nome, cor) {
    const s = svg('svg', { viewBox: '0 0 100 100', class: 'forma', 'aria-hidden': 'true' });
    const f = FORMAS[nome].desenhar();
    f.setAttribute('fill', cor || CORES[C.aleatorio(0, CORES.length - 1)]);
    f.setAttribute('stroke', 'rgba(0,0,0,0.18)');
    f.setAttribute('stroke-width', 3);
    s.appendChild(f);
    return s;
  }
  const comArtigo = n => (['círculo', 'quadrado', 'retângulo', 'triângulo', 'losango', 'pentágono', 'hexágono'].includes(n) ? 'o ' : 'a ') + n;

  Q.criarJogo({
    id: 'formas', nome: 'Formas', icone: '🔷', cor: 'roxo', descricao: 'Formas geométricas',
    texto: 'Como queres jogar?',
    niveis: [
      { id: 'nome-basicas', nome: 'Que forma é?', icone: '🟦', cor: 'verde', descricao: 'Círculo, quadrado…', formas: BASICAS, modo: 'nome' },
      { id: 'encontrar', nome: 'Encontra a forma', icone: '🔍', cor: 'azul', descricao: 'Toca na forma certa', formas: TODAS, modo: 'encontrar' },
      { id: 'nome-todas', nome: 'Mais formas', icone: '🔶', cor: 'laranja', descricao: 'Pentágono, hexágono…', formas: TODAS, modo: 'nome' },
      { id: 'lados', nome: 'Conta os lados', icone: '📐', cor: 'rosa', descricao: 'Quantos lados tem?', formas: ['triângulo', 'quadrado', 'retângulo', 'losango', 'pentágono', 'hexágono'], modo: 'lados' }
    ],
    perguntas: 8,
    gerar(nivel) {
      const nome = nivel.formas[C.aleatorio(0, nivel.formas.length - 1)];
      if (nivel.modo === 'encontrar') {
        const outras = C.baralhar(TODAS.filter(n => n !== nome)).slice(0, 3);
        return {
          mostrar: el('div', {}, [pergunta('Toca n' + comArtigo(nome) + '!')]),
          aria: 'Toca n' + comArtigo(nome),
          resposta: nome, opcoes: C.baralhar([nome].concat(outras)),
          rotulo: n => desenhoForma(n), rotuloAria: n => n, chaveUnica: nome
        };
      }
      if (nivel.modo === 'lados') {
        const lados = FORMAS[nome].lados;
        return {
          mostrar: el('div', {}, [pergunta('Quantos lados tem?'), desenhoForma(nome)]),
          aria: 'Quantos lados tem esta forma?',
          resposta: lados, opcoes: [3, 4, 5, 6], chaveUnica: nome
        };
      }
      const outras = C.baralhar(nivel.formas.filter(n => n !== nome)).slice(0, 3);
      return {
        mostrar: el('div', {}, [pergunta('Que forma é esta?'), desenhoForma(nome)]),
        aria: 'Que forma é esta?',
        resposta: nome, opcoes: C.baralhar([nome].concat(outras)), chaveUnica: nome
      };
    }
  });
})();

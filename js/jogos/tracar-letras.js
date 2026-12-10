/* Jogo: Traçar letras. Seguir com o dedo as setas de cada traço da letra, pela ordem certa.
 * Usa as letras escolhidas pelo adulto e o tipo de letra (computador ou manuscrita) do ecrã de Português.
 * Na manuscrita, as minúsculas têm traços de letra manuscrita; as maiúsculas usam traços simples.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const P = Portugues;
  const NS = 'http://www.w3.org/2000/svg';

  const LETRAS_POR_JOGO = 6;
  const TOLERANCIA = 11;   // distância (em unidades da caixa 100×135) a que o dedo pode estar do traço
  const PASSO = 1.5;       // distância entre pontos de controlo do traço

  const NIVEIS = [
    { id: 'maiusculas', nome: 'MAIÚSCULAS', icone: '✍️', cor: 'azul', descricao: 'A B C', tipo: 'maiusculas' },
    { id: 'minusculas', nome: 'minúsculas', icone: '✍️', cor: 'rosa', descricao: 'a b c', tipo: 'minusculas' }
  ];

  function svg(tag, attrs) {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v);
    return n;
  }

  // Pontos ao longo de um caminho SVG
  function amostrar(d, medidor) {
    const p = svg('path', { d });
    medidor.appendChild(p);
    const total = p.getTotalLength();
    const pontos = [];
    for (let s = 0; s <= total; s += PASSO) { const q = p.getPointAtLength(s); pontos.push({ x: q.x, y: q.y }); }
    const fim = p.getPointAtLength(total);
    pontos.push({ x: fim.x, y: fim.y });
    p.remove();
    return { pontos, total };
  }

  function iniciar(ecra) {
    let limpar = null;

    function menu() {
      if (limpar) { limpar(); limpar = null; }
      C.escolherNivel(ecra, 'tracar-letras', 'Que letras queres escrever?', NIVEIS, jogar);
    }

    function jogar(nivel) {
      const letras = P.permitidas(nivel.tipo);
      if (!letras.length) {
        P.semLetras(ecra, 'Não há letras ' + (nivel.tipo === 'maiusculas' ? 'maiúsculas' : 'minúsculas') + ' escolhidas.', menu);
        return;
      }
      const estilo = P.estiloLetra();
      const lista = [];
      while (lista.length < LETRAS_POR_JOGO) lista.push(...C.baralhar(letras));
      const jogo = lista.slice(0, Math.min(LETRAS_POR_JOGO, Math.max(letras.length, 3)));

      let indice = 0;
      let foras = 0;
      let forasLetra = 0;

      ecra.replaceChildren();
      const barra = C.barraProgresso(jogo.length);
      const modelo = el('div', { class: 'tr-modelo' });
      const exemplo = el('div', { class: 'tr-exemplo' });
      const mensagem = el('div', { class: 'mensagem', 'aria-live': 'polite' });
      const desenho = svg('svg', { class: 'tr-quadro', viewBox: '-5 0 110 135', role: 'img' });
      const medidor = svg('svg', { width: '0', height: '0', style: 'position:absolute' });
      const btnRepetir = el('button', { class: 'btn-grande cor-laranja tr-repetir', text: '↺ Começar a letra outra vez' });

      ecra.appendChild(el('div', { class: 'jogo-tracar' }, [
        barra.el,
        el('div', { class: 'tr-area' }, [
          el('div', { class: 'tr-lado' }, [modelo, exemplo]),
          el('div', { class: 'tr-papel' }, [desenho]),
        ]),
        mensagem,
        el('div', { class: 'def-botoes tr-botoes' }, [btnRepetir]),
        medidor
      ]));

      let tracos = [];   // { pontos, total, feito: path, k }
      let atual = 0;
      let terminado = false;

      function novaLetra() {
        const l = jogo[indice];
        forasLetra = 0;
        terminado = false;
        atual = 0;
        mensagem.textContent = 'Começa no ponto verde e segue as setas.';
        mensagem.className = 'mensagem';
        modelo.textContent = P.escrever(l, nivel.tipo);
        const pal = P.PALAVRAS.find(p => p.imagem && p.palavra[0] === l && P.palavraPermitida(p.palavra, nivel.tipo));
        exemplo.replaceChildren(...(pal ? [
          el('span', { class: 'tr-exemplo-imagem', 'aria-hidden': 'true', text: pal.imagem }),
          el('span', { class: 'tr-exemplo-palavra', text: P.escrever(pal.palavra, nivel.tipo) })
        ] : []));
        desenho.setAttribute('aria-label', 'Traça a letra ' + P.escrever(l, nivel.tipo));

        const caminhos = TracosLetras.tracos(l, nivel.tipo, estilo) || [];
        desenho.replaceChildren();
        // Pauta
        [[10, 'tr-linha'], [50, 'tr-linha meio'], [90, 'tr-linha base']].forEach(([y, c]) =>
          desenho.appendChild(svg('line', { x1: -5, x2: 105, y1: y, y2: y, class: c })));
        const gTraco = svg('g'), gFeito = svg('g'), gTinta = svg('g'), gSetas = svg('g');
        desenho.append(gTraco, gFeito, gSetas, gTinta);

        tracos = caminhos.map(d => {
          const a = amostrar(d, medidor);
          gTraco.appendChild(svg('path', { d, class: 'tr-guia' }));
          gTraco.appendChild(svg('path', { d, class: 'tr-centro' }));
          const feito = svg('path', { d, class: 'tr-feito', 'stroke-dasharray': a.total + ' ' + a.total, 'stroke-dashoffset': a.total });
          gFeito.appendChild(feito);
          return Object.assign(a, { d, feito, k: 0 });
        });
        tracos.gSetas = gSetas;
        tracos.gTinta = gTinta;
        desenharSetas();
      }

      // Setas e ponto de partida só do traço que se está a fazer
      function desenharSetas() {
        const g = tracos.gSetas;
        g.replaceChildren();
        const t = tracos[atual];
        if (!t) return;
        const pts = t.pontos;
        const cada = Math.max(8, Math.round(22 / PASSO));
        for (let i = cada; i < pts.length - 4; i += cada) {
          const a = pts[i - 2], b = pts[Math.min(i + 2, pts.length - 1)];
          const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
          g.appendChild(svg('path', {
            d: 'M-3.5 -3.5 L3 0 L-3.5 3.5', class: 'tr-seta' + (i <= t.k ? ' passada' : ''),
            transform: 'translate(' + pts[i].x + ' ' + pts[i].y + ') rotate(' + ang + ')'
          }));
        }
        const ini = pts[0];
        const fim = pts[pts.length - 1];
        g.appendChild(svg('circle', { cx: fim.x, cy: fim.y, r: 3.2, class: 'tr-fim' }));
        g.appendChild(svg('circle', { cx: ini.x, cy: ini.y, r: 6.5, class: 'tr-inicio' + (t.k > 0 ? ' comecado' : '') }));
        const n = svg('text', { x: ini.x, y: ini.y + 2.6, class: 'tr-numero' });
        n.textContent = String(atual + 1);
        g.appendChild(n);
      }

      function pontoSvg(e) {
        const m = desenho.getScreenCTM();
        if (!m) return null;
        const p = desenho.createSVGPoint();
        p.x = e.clientX; p.y = e.clientY;
        const q = p.matrixTransform(m.inverse());
        return { x: q.x, y: q.y };
      }
      const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

      // ----- Seguir o dedo -----
      let aTracar = false;
      let tinta = null;
      let tintaPts = '';

      function comecar(e) {
        if (terminado || e.button > 0) return;
        const t = tracos[atual];
        const p = pontoSvg(e);
        if (!t || !p) return;
        e.preventDefault();
        // Tem de começar perto do sítio onde o traço vai (início, ou onde ficou)
        if (dist(p, t.pontos[t.k]) > TOLERANCIA * 1.4) {
          mensagem.textContent = t.k === 0 ? 'Começa no ponto verde com o número ' + (atual + 1) + '.' : 'Continua onde paraste.';
          mensagem.className = 'mensagem dica';
          C.som('errado');
          return;
        }
        aTracar = true;
        try { desenho.setPointerCapture(e.pointerId); } catch (err) { /* ignorar */ }
        tinta = svg('polyline', { class: 'tr-tinta', points: '' });
        tintaPts = p.x.toFixed(1) + ',' + p.y.toFixed(1);
        tinta.setAttribute('points', tintaPts);
        tracos.gTinta.appendChild(tinta);
        mensagem.textContent = '';
        mensagem.className = 'mensagem';
        mover(e);
      }

      function mover(e) {
        if (!aTracar) return;
        const t = tracos[atual];
        const p = pontoSvg(e);
        if (!t || !p) return;
        e.preventDefault();
        tintaPts += ' ' + p.x.toFixed(1) + ',' + p.y.toFixed(1);
        tinta.setAttribute('points', tintaPts);
        // Avança até ao ponto mais adiantado (perto) do traço
        let melhor = -1;
        for (let j = t.k; j < Math.min(t.pontos.length, t.k + 14); j++) {
          if (dist(p, t.pontos[j]) <= TOLERANCIA) melhor = j;
        }
        if (melhor > t.k) {
          t.k = melhor;
          t.feito.setAttribute('stroke-dashoffset', String(t.total * (1 - t.k / (t.pontos.length - 1))));
          desenharSetas();
        } else if (dist(p, t.pontos[t.k]) > TOLERANCIA * 2.4) {
          // Saiu do traço
          aTracar = false;
          foras++;
          forasLetra++;
          C.som('errado');
          mensagem.textContent = 'Ups, saíste do caminho. Continua onde paraste!';
          mensagem.className = 'mensagem errado';
          if (tinta) { tinta.classList.add('fora'); const x = tinta; setTimeout(() => x.remove(), 500); tinta = null; }
          return;
        }
        if (t.k >= t.pontos.length - 3) tracoFeito();
      }

      function largar() {
        if (!aTracar) return;
        aTracar = false;
        if (tinta) { const x = tinta; setTimeout(() => x.remove(), 300); tinta = null; }
      }

      function tracoFeito() {
        const t = tracos[atual];
        t.feito.setAttribute('stroke-dashoffset', '0');
        aTracar = false;
        if (tinta) { const x = tinta; setTimeout(() => x.remove(), 300); tinta = null; }
        C.som('toque');
        atual++;
        if (atual >= tracos.length) letraFeita();
        else { desenharSetas(); mensagem.textContent = 'Agora o traço ' + (atual + 1) + '!'; mensagem.className = 'mensagem'; }
      }

      function letraFeita() {
        terminado = true;
        tracos.gSetas.replaceChildren();
        desenho.classList.add('completa');
        barra.marcar(indice, forasLetra === 0 ? 'certo' : 'meio');
        C.som('certo');
        C.confetis(30);
        mensagem.textContent = P.elogio();
        mensagem.className = 'mensagem certo';
        setTimeout(() => {
          desenho.classList.remove('completa');
          indice++;
          if (indice >= jogo.length) terminar();
          else novaLetra();
        }, 1500);
      }

      function terminar() {
        if (limpar) { limpar(); limpar = null; }
        const estrelas = foras <= 1 ? 3 : foras <= 5 ? 2 : 1;
        C.guardar('tracar-letras:' + nivel.id, estrelas);
        C.ecraFinal(ecra, {
          estrelas,
          mensagem: 'Escreveste ' + jogo.length + ' letras' + (foras ? ' e saíste do caminho ' + foras + (foras === 1 ? ' vez.' : ' vezes.') : ' sem sair do caminho!'),
          aoRepetir: () => jogar(nivel),
          aoVoltar: menu
        });
      }

      btnRepetir.addEventListener('click', () => { if (!terminado) novaLetra(); });
      desenho.addEventListener('pointerdown', comecar);
      desenho.addEventListener('pointermove', mover);
      desenho.addEventListener('pointerup', largar);
      desenho.addEventListener('pointercancel', largar);
      // Evita que o ecrã se mexa enquanto se traça (iPad)
      const travarToque = e => { if (aTracar) e.preventDefault(); };
      document.addEventListener('touchmove', travarToque, { passive: false });
      limpar = () => document.removeEventListener('touchmove', travarToque);

      novaLetra();
    }

    menu();
    return () => { if (limpar) limpar(); };
  }

  App.registarJogo({
    id: 'tracar-letras',
    categoria: 'portugues',
    nome: 'Traçar letras',
    icone: '✍️',
    cor: 'azul',
    descricao: 'Escreve a letra com o dedo',
    iniciar
  });
})();

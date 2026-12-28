/* Jogo: Descobre as diferenças. Dois cenários quase iguais; tocar onde estão as diferenças.
 * Usa os cenários do jogo "Cada coisa no seu lugar" e cria diferenças ao acaso em cada jogo.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const JOGO = 'diferencas';
  const { CENARIOS } = CenariosDados;

  const NIVEIS = [
    { id: 'facil', nome: 'Fácil', icone: '🟢', cor: 'verde', descricao: '3 diferenças', total: 3, tipos: ['falta', 'troca', 'extra'] },
    { id: 'medio', nome: 'Médio', icone: '🟠', cor: 'laranja', descricao: '5 diferenças', total: 5, tipos: ['falta', 'troca', 'extra', 'tamanho'] },
    { id: 'dificil', nome: 'Difícil', icone: '🔴', cor: 'rosa', descricao: '7 diferenças', total: 7, tipos: ['falta', 'troca', 'extra', 'tamanho', 'cor'] },
    // Níveis com cenários cheios de pormenores e diferenças cada vez mais subtis
    { id: 'muito-dificil', nome: 'Muito difícil', icone: '🟣', cor: 'roxo', descricao: '8 diferenças, cenários cheios', total: 8, ricos: true,
      tipos: ['falta', 'troca', 'tamanho', 'cor', 'espelho'] },
    { id: 'perito', nome: 'Perito', icone: '🧐', cor: 'azul', descricao: '10 diferenças subtis', total: 10, ricos: true, subtil: true,
      tipos: ['falta', 'parecido', 'tamanho', 'espelho', 'mover', 'rodar'] },
    { id: 'mestre', nome: 'Mestre', icone: '🏆', cor: 'laranja', descricao: '12 diferenças, sem ajuda', total: 12, ricos: true, subtil: true, semAjuda: true,
      tipos: ['falta', 'parecido', 'tamanho', 'espelho', 'mover', 'rodar', 'cor'] }
  ];

  // Trocas por objetos muito parecidos (para os níveis subtis)
  const PARECIDOS = [['🍎', '🍅'], ['🍐', '🍏'], ['🍊', '🍑'], ['🍋', '🧀'], ['🍇', '🫐'], ['🍓', '🍒'], ['🥕', '🌶️'], ['🥒', '🥬'],
    ['🐠', '🐟'], ['🐡', '🐠'], ['🦈', '🐬'], ['🐙', '🦑'], ['🦀', '🦞'], ['🐢', '🦎'], ['🐳', '🐋'], ['🐒', '🦍'], ['🐯', '🦁'],
    ['🐆', '🐅'], ['🦜', '🐦'], ['🐸', '🐢'], ['🐘', '🦏'], ['🦒', '🦌'], ['📕', '📗'], ['📓', '📔'], ['✏️', '🖊️'], ['🖍️', '🖊️'],
    ['📏', '📐'], ['🕒', '🕘'], ['🌍', '🌎'], ['🚕', '🚖'], ['🚓', '🚑'], ['🚲', '🛴'], ['🌙', '🌛'], ['⭐', '🌟'], ['🦉', '🐧'],
    ['🦇', '🐦‍⬛'], ['🐕', '🐩'], ['🎈', '🎀'], ['🍭', '🍬'], ['🍦', '🍨'], ['🍿', '🥤'], ['🧸', '🐻'], ['🎯', '🥏'], ['🎁', '📦'],
    ['🥖', '🥐'], ['🍞', '🥯'], ['🥛', '🧋'], ['🐈', '🐈‍⬛'], ['🌺', '🌸'], ['🍄', '🌰'], ['🐞', '🪲'], ['🐜', '🕷️'], ['🌽', '🌾'],
    ['🍌', '🥖'], ['🥔', '🥜'], ['🧅', '🧄'], ['🍆', '🫒'], ['🍅', '🍎'], ['🫑', '🥒'], ['🥚', '🥔'], ['🍯', '🍺'], ['🐟', '🐠']];
  function parecido(e) {
    const par = PARECIDOS.find(p => p.includes(e));
    return par ? par.find(x => x !== e) : null;
  }

  const EXTRAS = ['🎈', '⭐', '🍎', '🐸', '🌸', '🎁', '🍌', '🐞', '⚽', '🧦', '🍩', '🦄', '🐥', '🎀'];
  // objetos que ficam iguais ao espelho
  const SIMETRICOS = ['⭐', '🎈', '🍊', '🍑', '🥚', '🧺', '🎯', '🎁', '🌍', '🌺', '🍄', '🏮', '🍭', '🎆', '✨', '🪸', '🐞', '🐜', '🧅', '🧄', '🍅', '🍒', '🥥', '🐚', '🪼', '🗑️', '🎪', '🎡', '🤡', '🧸', '📚', '💡', '🕒'];
  // objetos cinzentos ou brancos, onde mudar a cor quase não se nota
  const SEM_COR = ['🥛', '⚓', '🛰️', '🐚', '🕰️', '🏰', '🦈', '🖼️', '🛏️'];

  // Cria a lista de objetos da imagem da esquerda e da direita, com as diferenças
  function criarDiferencas(cenario, nivel) {
    const esquerda = cenario.objetos.map(o => ({ ...o }));
    const direita = esquerda.map(o => ({ ...o }));
    const diferencas = [];
    const livres = C.baralhar(direita.map((_, i) => i));
    let tentativas = 0;
    while (diferencas.length < nivel.total && tentativas++ < 200) {
      const tipo = nivel.tipos[Math.floor(Math.random() * nivel.tipos.length)];
      if (tipo === 'extra') {
        // objeto novo num sítio livre, só na imagem da direita (ou só na da esquerda)
        const x = 8 + Math.random() * 84, y = 10 + Math.random() * 80;
        const todos = esquerda.concat(diferencas.filter(d => d.tipo === 'extra'));
        if (todos.some(o => Math.hypot(o.x - x, (o.y - y) * 0.75) < o.t / 2 + 9)) continue;
        const novo = { e: EXTRAS[Math.floor(Math.random() * EXTRAS.length)], x, y, t: 8 };
        (Math.random() < 0.5 ? direita : esquerda).push(novo);
        diferencas.push({ tipo, x, y, t: 8 });
        continue;
      }
      if (!livres.length) continue;
      const i = livres[livres.length - 1];
      const o = direita[i];
      if (tipo === 'cor' && SEM_COR.includes(o.e)) continue;
      if (tipo === 'espelho' && SIMETRICOS.includes(o.e)) continue;
      livres.pop();
      if (tipo === 'falta') o.escondido = true;
      else if (tipo === 'troca') o.e = EXTRAS.filter(e => e !== o.e)[Math.floor(Math.random() * (EXTRAS.length - 1))];
      else if (tipo === 'tamanho') o.escala = nivel.subtil ? (Math.random() < 0.5 ? 0.72 : 1.3) : (Math.random() < 0.5 ? 0.6 : 1.4);
      else if (tipo === 'cor') o.cor = true;
      else if (tipo === 'espelho') o.espelho = true;
      else if (tipo === 'rodar') o.rodar = (Math.random() < 0.5 ? -1 : 1) * (nivel.subtil ? 25 : 40);
      else if (tipo === 'parecido') {
        const p = parecido(o.e);
        if (!p) { livres.unshift(i); continue; }
        o.e = p;
      } else if (tipo === 'mover') {
        const dx = (Math.random() < 0.5 ? -1 : 1) * Math.max(3, o.t * 0.55);
        o.x = Math.min(96, Math.max(4, o.x + dx));
      }
      const orig = esquerda[i];
      // no "mover", a zona certa cobre o sítio antigo e o novo
      diferencas.push(tipo === 'mover'
        ? { tipo, x: (o.x + orig.x) / 2, y: o.y, t: o.t + Math.abs(o.x - orig.x) * 0.8 }
        : { tipo, x: o.x, y: o.y, t: o.t });
    }
    return { esquerda, direita, diferencas };
  }

  function cena(cenario, objetos) {
    const c = el('div', { class: 'cen-cena dif-cena' });
    c.appendChild(el('img', { class: 'cen-fundo', src: cenario.url, alt: '', draggable: 'false' }));
    objetos.forEach(o => {
      if (o.escondido) return;
      const s = el('span', { class: 'dif-objeto', 'aria-hidden': 'true', text: o.e });
      s.style.left = o.x + '%';
      s.style.top = o.y + '%';
      s.style.fontSize = o.t + 'cqw';
      let tr = 'translate(-50%, -50%)';
      if (o.escala) tr += ' scale(' + o.escala + ')';
      if (o.espelho) tr += ' scaleX(-1)';
      if (o.rodar) tr += ' rotate(' + o.rodar + 'deg)';
      if (tr.length > 21) s.style.transform = tr;
      if (o.cor) s.style.filter = 'hue-rotate(150deg) saturate(1.6)';
      c.appendChild(s);
    });
    return c;
  }

  function marca(c, d, classe) {
    const m = el('span', { class: classe });
    m.style.left = d.x + '%';
    m.style.top = d.y + '%';
    m.style.width = m.style.height = Math.max(9, d.t * 1.5) + 'cqw';
    c.appendChild(m);
    return m;
  }

  // Escolhe a disposição que deixa as imagens maiores no espaço livre do ecrã:
  // lado a lado ou uma por cima da outra. Usa toda a largura da janela (não só a coluna da app).
  function ajustarTamanho(area, cenas) {
    const MARGEM = 10, ESPACO = 10;
    function ajustar() {
      if (!area.isConnected) { window.removeEventListener('resize', aoMudar); return; }
      area.style.marginLeft = '0px';
      const estilo = getComputedStyle(document.body);
      const esq = parseFloat(estilo.paddingLeft) || 0, dir = parseFloat(estilo.paddingRight) || 0;
      const largura = document.documentElement.clientWidth - esq - dir - MARGEM * 2;
      const vv = window.visualViewport;
      const altura = (vv ? vv.height : window.innerHeight) - area.getBoundingClientRect().top - (parseFloat(estilo.paddingBottom) || 0) - MARGEM;
      const ladoALado = Math.min((largura - ESPACO) / 2, altura * 4 / 3);
      const empilhado = Math.min(largura, (altura - ESPACO) / 2 * 4 / 3);
      const lado = ladoALado >= empilhado;
      const w = Math.max(160, Math.floor(lado ? ladoALado : empilhado));
      area.style.flexDirection = lado ? 'row' : 'column';
      area.style.alignItems = 'center';
      area.style.flexWrap = 'nowrap';
      area.style.gap = ESPACO + 'px';
      area.style.width = largura + 'px';
      cenas.forEach(c => { c.style.width = w + 'px'; c.style.minWidth = '0'; });
      // centrar na janela, mesmo que a coluna da app seja mais estreita
      area.style.marginLeft = (esq + MARGEM - area.getBoundingClientRect().left) + 'px';
    }
    let timer;
    function aoMudar() { clearTimeout(timer); timer = setTimeout(ajustar, 100); }
    window.addEventListener('resize', aoMudar);
    requestAnimationFrame(ajustar);
  }

  function iniciar(ecra) {
    let ultimo = null;

    function escolherNivel() {
      document.body.classList.remove('ecra-largo');
      C.escolherNivel(ecra, JOGO, 'Escolhe um nível:', NIVEIS, jogar);
    }

    function jogar(nivel) {
      ecra.replaceChildren();
      // durante o jogo, o ecrã usa toda a largura da janela (sem o limite da coluna da app)
      document.body.classList.add('ecra-largo');
      const fonte = nivel.ricos ? window.DiferencasCenarios : CENARIOS;
      const ids = Object.keys(fonte).filter(id => id !== ultimo);
      const id = ids[Math.floor(Math.random() * ids.length)];
      ultimo = id;
      const cenario = fonte[id];
      const { esquerda, direita, diferencas } = criarDiferencas(cenario, nivel);
      const total = diferencas.length;
      let achadas = 0, erros = 0, terminado = false;

      const contador = el('span', { class: 'deslizar-contador', text: '🔍 0 / ' + total });
      const ajuda = el('button', { class: 'btn-grande cor-laranja dif-ajuda', text: '💡 Ajuda' });
      if (nivel.semAjuda) ajuda.hidden = true;
      ecra.appendChild(el('div', { class: 'dif-topo' }, [
        el('p', { class: 'subtitulo puzzle-dica', text: 'Toca nas ' + total + ' diferenças!' }),
        contador, ajuda
      ]));
      const a = cena(cenario, esquerda), b = cena(cenario, direita);
      const area = el('div', { class: 'dif-area' }, [a, b]);
      ecra.appendChild(area);
      ajustarTamanho(area, [a, b]);

      function tocar(c, e) {
        if (terminado) return;
        const r = c.getBoundingClientRect();
        const px = e.clientX - r.left, py = e.clientY - r.top;
        const alvo = diferencas.find(d => !d.achada &&
          Math.hypot(px - d.x / 100 * r.width, py - d.y / 100 * r.height) < Math.max(28, d.t / 100 * r.width * 0.75));
        if (alvo) {
          alvo.achada = true;
          achadas++;
          [a, b].forEach(x => marca(x, alvo, 'dif-marca'));
          contador.textContent = '🔍 ' + achadas + ' / ' + total;
          C.som('certo');
          if (achadas === total) terminar();
        } else {
          erros++;
          C.som('errado');
          const m = marca(c, { x: px / r.width * 100, y: py / r.height * 100, t: 5 }, 'dif-errado');
          m.textContent = '✖';
          setTimeout(() => m.remove(), 700);
        }
      }
      [a, b].forEach(c => c.addEventListener('pointerdown', e => { e.preventDefault(); tocar(c, e); }));

      ajuda.addEventListener('click', () => {
        const d = diferencas.find(x => !x.achada);
        if (!d || terminado) return;
        erros += 2;
        C.som('toque');
        [a, b].forEach(x => { const m = marca(x, d, 'dif-pista'); setTimeout(() => m.remove(), 1400); });
      });

      function terminar() {
        terminado = true;
        const estrelas = erros <= 2 ? 3 : erros <= 6 ? 2 : 1;
        C.guardar(JOGO + ':' + nivel.id, estrelas);
        C.confetis(40);
        setTimeout(() => {
          if (!a.isConnected) return;
          C.ecraFinal(ecra, {
            estrelas,
            mensagem: 'Encontraste todas as ' + total + ' diferenças!',
            aoRepetir: () => jogar(nivel),
            aoVoltar: escolherNivel
          });
        }, 1200);
      }
    }

    escolherNivel();
    return () => document.body.classList.remove('ecra-largo');
  }

  App.registarJogo({
    id: 'diferencas',
    categoria: 'puzzles',
    nome: 'Descobre as diferenças',
    icone: '🔍',
    cor: 'rosa',
    descricao: 'Olha com atenção',
    iniciar
  });
})();

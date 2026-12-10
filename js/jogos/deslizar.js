/* Jogo: Desliza. Puzzle de deslizar: a imagem está baralhada e há um espaço vazio.
 * Arrasta (ou toca) uma peça ao lado do espaço vazio para a deslizar até lá.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const JOGO = 'deslizar';

  const NIVEIS = [
    { id: '3', nome: '3 × 3', icone: '🟢', cor: 'verde', descricao: '8 peças, com números', lado: 3, numeros: true },
    { id: '3s', nome: '3 × 3', icone: '🟠', cor: 'laranja', descricao: '8 peças, sem números', lado: 3, numeros: false },
    { id: '4', nome: '4 × 4', icone: '🔴', cor: 'rosa', descricao: '15 peças. Desafio!', lado: 4, numeros: true }
  ];

  function iniciar(ecra) {
    let limparAtual = null;
    const limpar = () => { if (limparAtual) { limparAtual(); limparAtual = null; } };

    function escolherNivel() {
      limpar();
      C.escolherNivel(ecra, JOGO, 'Escolhe o tamanho:', NIVEIS, escolherImagem);
    }

    function escolherImagem(nivel) {
      limpar();
      ecra.replaceChildren();
      ecra.appendChild(el('p', { class: 'subtitulo', text: 'Escolhe uma imagem:' }));
      const grelha = el('div', { class: 'grelha puzzle-imagens' });
      PuzzleImagens.forEach(imagem => {
        grelha.appendChild(el('button', {
          class: 'puzzle-imagem',
          onclick: () => { C.som('toque'); jogar(nivel, imagem); }
        }, [
          el('img', { src: imagem.url, alt: '', draggable: 'false' }),
          el('span', { class: 'nome', text: imagem.nome })
        ]));
      });
      ecra.appendChild(grelha);
    }

    function jogar(nivel, imagem) {
      limpar();
      ecra.replaceChildren();
      limparAtual = montar(ecra, nivel, imagem, (jogadas, baralhadas) => {
        const estrelas = jogadas <= baralhadas * 2 ? 3 : jogadas <= baralhadas * 4 ? 2 : 1;
        C.guardar(JOGO + ':' + nivel.id, estrelas);
        C.ecraFinal(ecra, {
          estrelas,
          mensagem: 'Conseguiste em ' + jogadas + ' jogadas!',
          aoRepetir: () => jogar(nivel, imagem),
          aoVoltar: escolherNivel
        });
      });
    }

    escolherNivel();
    return limpar;
  }

  function montar(ecra, nivel, imagem, aoTerminar) {
    const n = nivel.lado;
    const total = n * n;
    const vazioId = total - 1; // a última peça (canto inferior direito) é a que falta

    // posicoes[lugar] = id da peça nesse lugar
    let posicoes = [];
    for (let i = 0; i < total; i++) posicoes.push(i);

    // Baralhar com jogadas válidas a partir da imagem certa (garante que tem solução)
    const vizinhos = l => {
      const r = Math.floor(l / n), c = l % n, v = [];
      if (r > 0) v.push(l - n);
      if (r < n - 1) v.push(l + n);
      if (c > 0) v.push(l - 1);
      if (c < n - 1) v.push(l + 1);
      return v;
    };
    const baralhadas = n === 3 ? 24 : 50;
    do {
      let vazio = posicoes.indexOf(vazioId), anterior = -1;
      for (let k = 0; k < baralhadas; k++) {
        const opcoes = vizinhos(vazio).filter(v => v !== anterior);
        const escolha = opcoes[Math.floor(Math.random() * opcoes.length)];
        [posicoes[vazio], posicoes[escolha]] = [posicoes[escolha], posicoes[vazio]];
        anterior = vazio;
        vazio = escolha;
      }
    } while (posicoes.every((id, l) => id === l));

    let jogadas = 0;
    let terminado = false;

    const contador = el('span', { class: 'deslizar-contador', text: 'Jogadas: 0' });
    const referencia = el('img', { class: 'deslizar-referencia', src: imagem.url, alt: 'Imagem completa' });
    const tabuleiro = el('div', { class: 'deslizar-tabuleiro' });
    ecra.appendChild(el('p', { class: 'subtitulo puzzle-dica', text: 'Desliza as peças para o espaço vazio!' }));
    ecra.appendChild(el('div', { class: 'deslizar-area' }, [
      tabuleiro,
      el('div', { class: 'deslizar-lado' }, [referencia, contador])
    ]));

    const pecas = [];
    for (let id = 0; id < total; id++) {
      const r = Math.floor(id / n), c = id % n;
      const p = el('div', { class: 'deslizar-peca' + (id === vazioId ? ' falta' : '') }, [
        nivel.numeros ? el('span', { class: 'deslizar-numero', text: String(id + 1) }) : null
      ]);
      p.style.width = p.style.height = (100 / n) + '%';
      p.style.backgroundImage = 'url("' + imagem.url + '")';
      p.style.backgroundSize = (n * 100) + '% ' + (n * 100) + '%';
      p.style.backgroundPosition = (c / (n - 1) * 100) + '% ' + (r / (n - 1) * 100) + '%';
      tabuleiro.appendChild(p);
      pecas.push(p);
    }

    function colocar(id, dx, dy) {
      const l = posicoes.indexOf(id);
      const r = Math.floor(l / n), c = l % n;
      pecas[id].style.transform = 'translate(calc(' + (c * 100) + '% + ' + (dx || 0) + 'px), calc(' + (r * 100) + '% + ' + (dy || 0) + 'px))';
    }
    function colocarTodas() { for (let id = 0; id < total; id++) colocar(id); }
    colocarTodas();

    function mover(id) {
      const l = posicoes.indexOf(id), v = posicoes.indexOf(vazioId);
      [posicoes[l], posicoes[v]] = [posicoes[v], posicoes[l]];
      jogadas++;
      contador.textContent = 'Jogadas: ' + jogadas;
      C.som('toque');
      colocar(id);
      colocar(vazioId);
      if (posicoes.every((x, i) => x === i)) terminar();
    }

    function terminar() {
      terminado = true;
      pecas[vazioId].classList.remove('falta');
      tabuleiro.classList.add('completo');
      C.som('certo');
      C.confetis(50);
      setTimeout(() => { if (tabuleiro.isConnected) aoTerminar(jogadas, baralhadas); }, 1500);
    }

    // ===== Arrastar ou tocar =====
    let arrasto = null;

    tabuleiro.addEventListener('pointerdown', e => {
      if (arrasto || terminado) return;
      const id = pecas.indexOf(e.target.closest('.deslizar-peca'));
      if (id < 0 || id === vazioId) return;
      const l = posicoes.indexOf(id), v = posicoes.indexOf(vazioId);
      if (!vizinhos(l).includes(v)) { pecas[id].classList.add('abanar'); setTimeout(() => pecas[id].classList.remove('abanar'), 300); return; }
      e.preventDefault();
      const tam = tabuleiro.clientWidth / n;
      // direção para onde a peça pode ir
      const dir = { x: (v % n) - (l % n), y: Math.floor(v / n) - Math.floor(l / n) };
      arrasto = { id, pid: e.pointerId, x0: e.clientX, y0: e.clientY, dir, tam, d: 0 };
      pecas[id].classList.add('a-arrastar');
      try { tabuleiro.setPointerCapture(e.pointerId); } catch (err) { /* ignorar */ }
    });

    tabuleiro.addEventListener('pointermove', e => {
      if (!arrasto || e.pointerId !== arrasto.pid) return;
      e.preventDefault();
      const a = arrasto;
      const proj = (e.clientX - a.x0) * a.dir.x + (e.clientY - a.y0) * a.dir.y;
      a.d = Math.max(0, Math.min(a.tam, proj));
      a.moveu = a.moveu || Math.hypot(e.clientX - a.x0, e.clientY - a.y0) > 8;
      colocar(a.id, a.dir.x * a.d, a.dir.y * a.d);
    });

    function soltar(e) {
      if (!arrasto || e.pointerId !== arrasto.pid) return;
      const a = arrasto;
      arrasto = null;
      pecas[a.id].classList.remove('a-arrastar');
      // um toque (sem arrastar) ou arrastar mais de um terço da peça faz a jogada
      if (e.type !== 'pointercancel' && (!a.moveu || a.d > a.tam * 0.33)) mover(a.id);
      else colocar(a.id);
    }
    tabuleiro.addEventListener('pointerup', soltar);
    tabuleiro.addEventListener('pointercancel', soltar);
    const bloquear = e => { if (arrasto) e.preventDefault(); };
    tabuleiro.addEventListener('touchmove', bloquear, { passive: false });

    return () => {};
  }

  App.registarJogo({
    id: 'deslizar',
    categoria: 'puzzles',
    nome: 'Desliza',
    icone: '🔀',
    cor: 'roxo',
    descricao: 'Peças que deslizam',
    iniciar
  });
})();

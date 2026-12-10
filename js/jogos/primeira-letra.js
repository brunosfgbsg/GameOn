/* Jogo: Primeira letra. Vê a imagem, ouve a palavra e escolhe a letra com que começa.
 * Tocar numa das letras, ou escrever a letra no teclado.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const P = Portugues;

  const RONDAS = 10;

  const NIVEIS = [
    { id: 'maiusculas', nome: 'MAIÚSCULAS', icone: '🐱', cor: 'verde', descricao: '?ATO', tipo: 'maiusculas', opcoes: 3 },
    { id: 'minusculas', nome: 'minúsculas', icone: '🐸', cor: 'laranja', descricao: '?apo', tipo: 'minusculas', opcoes: 3 },
    { id: 'desafio', nome: 'Desafio', icone: '🏆', cor: 'roxo', descricao: '4 letras à escolha', tipo: 'misto', opcoes: 4 }
  ];

  function iniciar(ecra) {
    let limpar = null;

    function menu() {
      if (limpar) { limpar(); limpar = null; }
      C.escolherNivel(ecra, 'primeira-letra', 'Com que letra começa?', NIVEIS, jogar);
    }

    function jogar(nivel) {
      const tipos = nivel.tipo === 'misto' ? ['maiusculas', 'minusculas'] : [nivel.tipo];
      // Pares (palavra, tipo de letra) possíveis com as letras escolhidas
      let opcoes = [];
      tipos.forEach(t => {
        const letras = P.permitidas(t);
        if (letras.length < 2) return;
        P.PALAVRAS
          .filter(p => !P.temAcento(p.palavra[0]) && P.palavraPermitida(p.palavra, t, letras))
          .forEach(p => opcoes.push({ p, t, letras }));
      });
      // Sem voz, a criança precisa da imagem para saber a palavra
      opcoes = opcoes.filter(o => o.p.imagem);
      if (opcoes.length < 3) {
        P.semLetras(ecra, 'Com as letras escolhidas há poucas palavras para este jogo.', menu);
        return;
      }

      let ronda = 0;
      let perfeitas = 0;
      let erros = 0;
      let bloqueado = false;
      let atual = null;
      const usadas = [];

      ecra.replaceChildren();
      const barra = C.barraProgresso(RONDAS);
      const imagem = el('button', { class: 'pt-imagem', 'aria-label': 'Ouvir a palavra', onclick: () => P.falar(atual.p.palavra) });
      const palavra = el('div', { class: 'pt-palavra' });
      const escolhas = el('div', { class: 'pt-escolhas', role: 'group', 'aria-label': 'Letras para escolher' });
      const mensagem = el('div', { class: 'mensagem', 'aria-live': 'polite' });

      ecra.appendChild(el('div', { class: 'jogo-primeira' }, [
        barra.el,
        el('div', { class: 'quadro pt-quadro' }, [
          imagem,
          el('div', { class: 'pt-linha' }, [palavra, P.botaoOuvir(() => P.falar(atual.p.palavra), 'Ouvir a palavra')])
        ]),
        mensagem,
        escolhas
      ]));

      function novaRonda() {
        erros = 0;
        bloqueado = false;
        mensagem.textContent = '';
        mensagem.className = 'mensagem';
        let livres = opcoes.filter(o => !usadas.includes(o.p.palavra));
        if (!livres.length) { usadas.length = 0; livres = opcoes; }
        atual = livres[C.aleatorio(0, livres.length - 1)];
        usadas.push(atual.p.palavra);

        const t = atual.t;
        const primeira = atual.p.palavra[0];
        imagem.textContent = atual.p.imagem || '👂';
        imagem.classList.toggle('sem-imagem', !atual.p.imagem);
        palavra.replaceChildren(
          el('span', { class: 'pt-falta', text: '?' }),
          el('span', { text: P.escrever(atual.p.palavra.slice(1), t) })
        );
        palavra.setAttribute('aria-label', 'Palavra a que falta a primeira letra');

        const outras = C.baralhar(atual.letras.filter(l => l !== primeira)).slice(0, nivel.opcoes - 1);
        escolhas.replaceChildren(...C.baralhar([primeira].concat(outras)).map(l => el('button', {
          class: 'pt-escolha', 'data-letra': l, text: P.escrever(l, t),
          'aria-label': 'Letra ' + P.escrever(l, t),
          onclick: e => escolher(l, e.currentTarget)
        })));
        setTimeout(() => P.falar(atual.p.palavra), 250);
      }

      function escolher(l, botao) {
        if (bloqueado) return;
        const primeira = atual.p.palavra[0];
        if (l === primeira) {
          bloqueado = true;
          if (erros === 0) perfeitas++;
          barra.marcar(ronda, erros === 0 ? 'certo' : 'meio');
          C.som('certo');
          botao.classList.add('certo');
          palavra.replaceChildren(el('span', { class: 'pt-resolvida', text: P.escrever(atual.p.palavra, atual.t) }));
          mensagem.textContent = P.elogio();
          mensagem.className = 'mensagem certo';
          setTimeout(() => P.falar(atual.p.palavra), 300);
          setTimeout(() => {
            ronda++;
            if (ronda >= RONDAS) terminar();
            else novaRonda();
          }, 1500);
        } else {
          erros++;
          C.som('errado');
          botao.classList.add('errado');
          botao.disabled = true;
          mensagem.textContent = 'Essa não. Olha bem para a imagem!';
          mensagem.className = 'mensagem errado';
          P.falar(atual.p.palavra);
        }
      }

      function terminar() {
        if (limpar) { limpar(); limpar = null; }
        const estrelas = perfeitas >= 9 ? 3 : perfeitas >= 6 ? 2 : 1;
        C.guardar('primeira-letra:' + nivel.id, estrelas);
        C.ecraFinal(ecra, {
          estrelas,
          mensagem: 'Acertaste ' + perfeitas + ' de ' + RONDAS + ' à primeira.',
          aoRepetir: () => jogar(nivel),
          aoVoltar: menu
        });
      }

      function teclaFisica(e) {
        if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
        const b = escolhas.querySelector('.pt-escolha[data-letra="' + e.key.toLowerCase() + '"]:not(:disabled)');
        if (b) { e.preventDefault(); escolher(b.dataset.letra, b); }
      }
      if (limpar) limpar();
      document.addEventListener('keydown', teclaFisica);
      limpar = () => document.removeEventListener('keydown', teclaFisica);

      novaRonda();
    }

    menu();
    return () => { if (limpar) limpar(); P.calar(); };
  }

  App.registarJogo({
    id: 'primeira-letra',
    categoria: 'portugues',
    nome: 'Primeira letra',
    icone: '🔍',
    cor: 'verde',
    descricao: 'Com que letra começa?',
    iniciar
  });
})();

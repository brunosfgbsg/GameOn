/* Jogos: Soletrar (montar a palavra letra a letra) e Sílabas (juntar as sílabas pela ordem certa).
 * Arrastar as peças para os espaços, tocar numa peça para a pôr no próximo espaço,
 * ou (no Soletrar) escrever as letras no teclado. Uma peça só fica se for a certa.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const P = Portugues;

  const RONDAS = 8;

  const JOGOS = {
    soletrar: {
      nome: 'Soletrar', pergunta: 'Que letras queres usar?',
      niveis: [
        { id: 'maiusculas', nome: 'MAIÚSCULAS', icone: '🔠', cor: 'azul', descricao: 'G A T O', tipo: 'maiusculas' },
        { id: 'minusculas', nome: 'minúsculas', icone: '🔡', cor: 'rosa', descricao: 'g a t o', tipo: 'minusculas' },
        { id: 'desafio', nome: 'Desafio', icone: '🏆', cor: 'roxo', descricao: 'Palavras grandes e letras a mais', tipo: 'misto', desafio: true }
      ],
      pecas: p => p.palavra.split('')
    },
    silabas: {
      nome: 'Sílabas', pergunta: 'Que letras queres usar?',
      niveis: [
        { id: 'maiusculas', nome: 'MAIÚSCULAS', icone: '🧱', cor: 'laranja', descricao: 'GA + TO', tipo: 'maiusculas' },
        { id: 'minusculas', nome: 'minúsculas', icone: '🧱', cor: 'verde', descricao: 'ga + to', tipo: 'minusculas' },
        { id: 'desafio', nome: 'Desafio', icone: '🏆', cor: 'roxo', descricao: 'Palavras com 3 ou 4 sílabas', tipo: 'misto', desafio: true }
      ],
      pecas: p => p.silabas.slice()
    }
  };

  function escolherPalavras(jogoId, nivel) {
    const tipos = nivel.tipo === 'misto' ? ['maiusculas', 'minusculas'] : [nivel.tipo];
    const todas = [];
    tipos.forEach(t => {
      const letras = P.permitidas(t);
      P.PALAVRAS.forEach(p => {
        if (!P.palavraPermitida(p.palavra, t, letras)) return;
        const n = jogoId === 'silabas' ? p.silabas.length : p.palavra.length;
        if (jogoId === 'silabas' && n < 2) return;
        todas.push({ p, t, letras, n });
      });
    });
    // Tamanho conforme o nível; se as letras escolhidas derem poucas palavras, usa todas as que houver
    let lista = todas.filter(x => nivel.desafio
      ? (jogoId === 'silabas' ? x.n >= 3 : x.n >= 5)
      : (jogoId === 'silabas' || x.n <= 6));
    if (new Set(lista.map(x => x.p.palavra)).size < RONDAS) lista = todas;
    lista = P.preferirImagens(lista, RONDAS);
    // Da mais curta para a mais comprida, com um pouco de surpresa
    const vistas = new Set();
    const escolhidas = C.baralhar(lista).filter(x => !vistas.has(x.p.palavra) && vistas.add(x.p.palavra)).slice(0, RONDAS);
    return escolhidas.sort((a, b) => a.n - b.n);
  }

  function criarJogo(jogoId) {
    const J = JOGOS[jogoId];

    return function iniciar(ecra) {
      let limpar = null;

      function menu() {
        if (limpar) { limpar(); limpar = null; }
        C.escolherNivel(ecra, jogoId, J.pergunta, J.niveis, jogar);
      }

      function jogar(nivel) {
        const palavras = escolherPalavras(jogoId, nivel);
        if (palavras.length < 3) {
          P.semLetras(ecra, 'Com as letras escolhidas há poucas palavras para este jogo.', menu);
          return;
        }
        const total = palavras.length;

        let ronda = 0;
        let perfeitas = 0;
        let erros = 0;
        let errosNoEspaco = 0;
        let bloqueado = false;
        let atual = null;
        let espacos = [];   // texto certo de cada espaço
        let postos = [];    // peça posta em cada espaço (ou null)
        let monte = [];     // peças por usar: { id, texto }

        ecra.replaceChildren();
        const barra = C.barraProgresso(total);
        const imagem = el('button', { class: 'pt-imagem', 'aria-label': 'Ouvir a palavra', onclick: () => P.falar(atual.p.palavra) });
        const modelo = el('div', { class: 'pt-modelo', 'aria-hidden': 'true' });
        const zonaEspacos = el('div', { class: 'pt-espacos ' + jogoId });
        const zonaMonte = el('div', { class: 'pt-monte ' + jogoId, 'aria-label': 'Peças' });
        const mensagem = el('div', { class: 'mensagem', 'aria-live': 'polite' });

        ecra.appendChild(el('div', { class: 'jogo-montar' }, [
          barra.el,
          el('div', { class: 'quadro pt-quadro' }, [
            el('div', { class: 'pt-linha' }, [imagem, modelo, P.botaoOuvir(() => P.falar(atual.p.palavra), 'Ouvir a palavra')]),
            zonaEspacos
          ]),
          mensagem,
          zonaMonte
        ]));

        function novaRonda() {
          atual = palavras[ronda];
          erros = 0;
          errosNoEspaco = 0;
          bloqueado = false;
          mensagem.textContent = '';
          mensagem.className = 'mensagem';
          espacos = J.pecas(atual.p).map(x => P.escrever(x, atual.t));
          postos = espacos.map(() => null);
          const pecas = espacos.slice();
          // No desafio do Soletrar há letras a mais para baralhar
          if (nivel.desafio && jogoId === 'soletrar') {
            const extra = C.baralhar(atual.letras.filter(l => !atual.p.palavra.split('').some(x => P.base(x) === l))).slice(0, 2);
            extra.forEach(l => pecas.push(P.escrever(l, atual.t)));
          }
          monte = C.baralhar(pecas.map((texto, i) => ({ id: 'p' + ronda + '-' + i, texto })));
          // Palavra sem imagem: mostra-se escrita, para a criança a ler e copiar
          imagem.textContent = atual.p.imagem;
          imagem.hidden = !atual.p.imagem;
          modelo.textContent = atual.p.imagem ? '' : P.escrever(atual.p.palavra, atual.t);
          modelo.hidden = !!atual.p.imagem;
          desenhar();
          setTimeout(() => P.falar(atual.p.palavra), 250);
        }

        function proximoLivre() { return postos.indexOf(null); }

        function desenhar() {
          zonaEspacos.replaceChildren(...espacos.map((_, i) => {
            const e = el('div', { class: 'pt-espaco' + (postos[i] ? ' cheio' : ''), 'data-espaco': String(i) });
            if (postos[i]) e.appendChild(el('span', { class: 'pt-peca posta', text: postos[i].texto }));
            if (!postos[i] && i === proximoLivre()) e.classList.add('proximo');
            return e;
          }));
          zonaMonte.replaceChildren(...monte.map(peca => {
            const b = el('button', { class: 'pt-peca', 'data-id': peca.id, 'aria-label': peca.texto, text: peca.texto });
            P.prepararArrasto(b, {
              seletorAlvo: '.pt-espaco',
              podeArrastar: () => !bloqueado,
              aoTocar: () => { const i = proximoLivre(); if (i >= 0) tentar(peca, i); },
              aoLargar: (x, y) => {
                const sob = document.elementFromPoint(x, y);
                const espaco = sob && sob.closest('.pt-espaco');
                if (espaco) tentar(peca, Number(espaco.dataset.espaco));
              }
            });
            return b;
          }));
        }

        function tentar(peca, i) {
          if (bloqueado) return;
          if (!postos[i] && espacos[i] === peca.texto) {
            postos[i] = peca;
            monte = monte.filter(x => x !== peca);
            errosNoEspaco = 0;
            C.som('toque');
            if (jogoId === 'soletrar') P.falarLetra(peca.texto);
            else P.falar(peca.texto.toLowerCase());
            mensagem.textContent = '';
            mensagem.className = 'mensagem';
            desenhar();
            const posta = zonaEspacos.querySelector('[data-espaco="' + i + '"] .pt-peca');
            if (posta) posta.classList.add('certo');
            if (postos.every(Boolean)) rondaCompleta();
          } else {
            erros++;
            errosNoEspaco++;
            C.som('errado');
            const b = zonaMonte.querySelector('[data-id="' + peca.id + '"]');
            if (b) { b.classList.remove('abanar'); void b.offsetWidth; b.classList.add('abanar'); }
            mensagem.textContent = 'Essa não vai aí. Tenta outra vez!';
            mensagem.className = 'mensagem errado';
            // Ao fim de 2 enganos, a peça certa brilha
            if (errosNoEspaco >= 2) {
              const precisa = espacos[proximoLivre()];
              const certa = [...zonaMonte.querySelectorAll('.pt-peca')].find(x => x.textContent === precisa);
              if (certa) certa.classList.add('dica');
              mensagem.textContent = 'Olha a peça que está a brilhar!';
              mensagem.className = 'mensagem dica';
            }
          }
        }

        function rondaCompleta() {
          bloqueado = true;
          if (erros === 0) perfeitas++;
          barra.marcar(ronda, erros === 0 ? 'certo' : 'meio');
          mensagem.textContent = P.elogio();
          mensagem.className = 'mensagem certo';
          zonaEspacos.classList.add('completa');
          setTimeout(() => { C.som('certo'); P.falar(atual.p.palavra); }, 350);
          C.confetis(25);
          setTimeout(() => {
            zonaEspacos.classList.remove('completa');
            ronda++;
            if (ronda >= total) terminar();
            else novaRonda();
          }, 1800);
        }

        function terminar() {
          if (limpar) { limpar(); limpar = null; }
          const estrelas = perfeitas >= total - 1 ? 3 : perfeitas >= total / 2 ? 2 : 1;
          C.guardar(jogoId + ':' + nivel.id, estrelas);
          C.ecraFinal(ecra, {
            estrelas,
            mensagem: 'Montaste ' + perfeitas + ' de ' + total + ' palavras sem enganos.',
            aoRepetir: () => jogar(nivel),
            aoVoltar: menu
          });
        }

        // Teclado físico (Soletrar): escrever a letra seguinte
        function teclaFisica(e) {
          if (jogoId !== 'soletrar' || e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
          const l = Portugues.base(e.key);
          if (!P.ALFABETO.includes(l)) return;
          e.preventDefault();
          const i = proximoLivre();
          if (i < 0 || bloqueado) return;
          const peca = monte.find(x => P.base(x.texto) === l && x.texto === espacos[i]) ||
            monte.find(x => P.base(x.texto) === l);
          if (peca) tentar(peca, i);
          else { erros++; errosNoEspaco++; C.som('errado'); }
        }
        if (limpar) limpar();
        document.addEventListener('keydown', teclaFisica);
        limpar = () => { document.removeEventListener('keydown', teclaFisica); P.limparFantasmas(); };

        novaRonda();
      }

      menu();
      return () => { if (limpar) limpar(); P.calar(); };
    };
  }

  App.registarJogo({
    id: 'soletrar',
    categoria: 'portugues',
    nome: 'Soletrar',
    icone: '✏️',
    cor: 'rosa',
    descricao: 'Monta a palavra letra a letra',
    iniciar: criarJogo('soletrar')
  });

  App.registarJogo({
    id: 'silabas',
    categoria: 'portugues',
    nome: 'Sílabas',
    icone: '🧱',
    cor: 'laranja',
    descricao: 'Junta os bocadinhos da palavra',
    iniciar: criarJogo('silabas')
  });
})();

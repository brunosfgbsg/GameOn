/* Ciência e natureza: jogos de animais.
 *  - Sons dos animais: ouve o som e escolhe o animal (ou explora livremente).
 *  - Onde vivem?: arrasta cada animal para a sua casa (quinta, mar, selva, polo, floresta).
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const S = window.SonsAnimais;

  // ===== Animais com som =====
  const ANIMAIS = [
    { id: 'vaca', nome: 'Vaca', artigo: 'A', emoji: '🐄', som: 'Muuu!', grupo: 'quinta' },
    { id: 'cao', nome: 'Cão', artigo: 'O', emoji: '🐶', som: 'Ão ão!', grupo: 'quinta' },
    { id: 'gato', nome: 'Gato', artigo: 'O', emoji: '🐱', som: 'Miau!', grupo: 'quinta' },
    { id: 'ovelha', nome: 'Ovelha', artigo: 'A', emoji: '🐑', som: 'Mééé!', grupo: 'quinta' },
    { id: 'pato', nome: 'Pato', artigo: 'O', emoji: '🦆', som: 'Quá quá!', grupo: 'quinta' },
    { id: 'galo', nome: 'Galo', artigo: 'O', emoji: '🐓', som: 'Cocorocó!', grupo: 'quinta' },
    { id: 'galinha', nome: 'Galinha', artigo: 'A', emoji: '🐔', som: 'Có có có!', grupo: 'quinta' },
    { id: 'porco', nome: 'Porco', artigo: 'O', emoji: '🐷', som: 'Oinc oinc!', grupo: 'quinta' },
    { id: 'cavalo', nome: 'Cavalo', artigo: 'O', emoji: '🐴', som: 'Iiiiih!', grupo: 'quinta' },
    { id: 'leao', nome: 'Leão', artigo: 'O', emoji: '🦁', som: 'Roooar!', grupo: 'selva' },
    { id: 'elefante', nome: 'Elefante', artigo: 'O', emoji: '🐘', som: 'Pruuu!', grupo: 'selva' },
    { id: 'macaco', nome: 'Macaco', artigo: 'O', emoji: '🐒', som: 'Uh uh ah ah!', grupo: 'selva' },
    { id: 'cobra', nome: 'Cobra', artigo: 'A', emoji: '🐍', som: 'Sssss!', grupo: 'selva' },
    { id: 'lobo', nome: 'Lobo', artigo: 'O', emoji: '🐺', som: 'Auuuu!', grupo: 'selva' },
    { id: 'coruja', nome: 'Coruja', artigo: 'A', emoji: '🦉', som: 'Uh uh!', grupo: 'selva' },
    { id: 'sapo', nome: 'Sapo', artigo: 'O', emoji: '🐸', som: 'Croac!', grupo: 'selva' },
    { id: 'passaro', nome: 'Pássaro', artigo: 'O', emoji: '🐦', som: 'Piu piu!', grupo: 'selva' },
    { id: 'abelha', nome: 'Abelha', artigo: 'A', emoji: '🐝', som: 'Bzzz!', grupo: 'selva' },
    { id: 'grilo', nome: 'Grilo', artigo: 'O', emoji: '🦗', som: 'Cri cri!', grupo: 'selva' },
    { id: 'rato', nome: 'Rato', artigo: 'O', emoji: '🐭', som: 'Chi chi!', grupo: 'selva' }
  ];
  // Animais que soam parecido não aparecem juntos como opções
  const PARECIDOS = [['galo', 'galinha'], ['rato', 'passaro'], ['grilo', 'passaro']];
  function parecidos(a, b) {
    return PARECIDOS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  }

  const ELOGIOS = ['Muito bem!', 'Boa!', 'Isso mesmo!', 'Fantástico!', 'Acertaste!', 'Que bom ouvido!'];
  const elogio = () => ELOGIOS[C.aleatorio(0, ELOGIOS.length - 1)];

  // ===== Sons dos animais =====
  const NIVEIS_SONS = [
    { id: 'explorar', nome: 'Explorar', icone: '👂', cor: 'azul', descricao: 'Toca e ouve' },
    { id: 'quinta', nome: 'Na quinta', icone: '🐄', cor: 'verde', descricao: '3 animais à escolha', grupo: 'quinta', opcoes: 3 },
    { id: 'selva', nome: 'Na natureza', icone: '🦁', cor: 'laranja', descricao: '3 animais à escolha', grupo: 'selva', opcoes: 3 },
    { id: 'desafio', nome: 'Desafio', icone: '🏆', cor: 'roxo', descricao: '4 animais à escolha', opcoes: 4 }
  ];
  const RONDAS_SONS = 8;

  function iniciarSons(ecra) {
    let temporizadores = [];
    const esperar = (f, ms) => temporizadores.push(setTimeout(f, ms));
    function limparTempos() { temporizadores.forEach(clearTimeout); temporizadores = []; S.calar(); }

    function menu() {
      limparTempos();
      C.escolherNivel(ecra, 'sons-animais', 'Quem faz este som?', NIVEIS_SONS, n => {
        S.preparar();
        if (n.id === 'explorar') explorar(); else jogar(n);
      });
    }

    function explorar() {
      ecra.replaceChildren();
      const balao = el('div', { class: 'nt-balao', 'aria-live': 'polite', text: 'Toca num animal para o ouvir!' });
      const grelha = el('div', { class: 'nt-animais' });
      ANIMAIS.forEach(a => {
        const b = el('button', {
          class: 'nt-animal', 'aria-label': a.nome,
          onclick: () => {
            S.tocar(a.id);
            balao.replaceChildren(
              el('span', { class: 'nt-balao-emoji', text: a.emoji }),
              el('span', { text: a.artigo + ' ' + a.nome.toLowerCase() + ' faz ' }),
              el('strong', { text: a.som })
            );
            balao.classList.remove('saltar'); void balao.offsetWidth; balao.classList.add('saltar');
            b.classList.remove('a-tocar'); void b.offsetWidth; b.classList.add('a-tocar');
          }
        }, [
          el('span', { class: 'nt-animal-emoji', 'aria-hidden': 'true', text: a.emoji }),
          el('span', { class: 'nt-animal-nome', text: a.nome })
        ]);
        grelha.appendChild(b);
      });
      ecra.appendChild(el('div', { class: 'jogo-natureza' }, [balao, grelha]));
    }

    function jogar(nivel) {
      limparTempos();
      const lista = nivel.grupo ? ANIMAIS.filter(a => a.grupo === nivel.grupo) : ANIMAIS;
      const sorteio = C.baralhar(lista).slice(0, RONDAS_SONS);
      let ronda = 0, perfeitas = 0, erros = 0, bloqueado = false, atual = null;

      ecra.replaceChildren();
      const barra = C.barraProgresso(RONDAS_SONS);
      const btnOuvir = el('button', {
        class: 'nt-ouvir', 'aria-label': 'Ouvir outra vez',
        onclick: () => ouvir()
      }, [el('span', { class: 'nt-ouvir-icone', 'aria-hidden': 'true', text: '🔊' }), el('span', { text: 'Ouvir' })]);
      const pista = el('div', { class: 'nt-pista', 'aria-live': 'polite' });
      const mensagem = el('div', { class: 'mensagem', 'aria-live': 'polite' });
      const escolhas = el('div', { class: 'nt-escolhas', role: 'group', 'aria-label': 'Animais para escolher' });

      ecra.appendChild(el('div', { class: 'jogo-natureza' }, [
        barra.el,
        el('div', { class: 'quadro nt-quadro' }, [
          el('p', { class: 'nt-pergunta', text: 'Quem faz este som?' }),
          btnOuvir,
          pista
        ]),
        mensagem,
        escolhas
      ]));

      function ouvir() {
        const dur = S.tocar(atual.id);
        btnOuvir.classList.add('a-tocar');
        esperar(() => btnOuvir.classList.remove('a-tocar'), Math.max(600, dur * 1000));
        if (!dur && localStorage.getItem('som') === 'off') {
          pista.textContent = 'O som está desligado. Pista: faz «' + atual.som + '»';
        }
      }

      function novaRonda() {
        erros = 0;
        bloqueado = false;
        mensagem.textContent = '';
        mensagem.className = 'mensagem';
        pista.textContent = '';
        atual = sorteio[ronda];
        const outros = C.baralhar(lista.filter(a => a.id !== atual.id && !parecidos(a.id, atual.id)));
        const opcoes = [atual];
        for (const o of outros) {
          if (opcoes.length >= nivel.opcoes) break;
          if (!opcoes.some(x => parecidos(x.id, o.id))) opcoes.push(o);
        }
        escolhas.replaceChildren(...C.baralhar(opcoes).map(a => el('button', {
          class: 'nt-animal grande', 'aria-label': a.nome,
          onclick: e => escolher(a, e.currentTarget)
        }, [
          el('span', { class: 'nt-animal-emoji', 'aria-hidden': 'true', text: a.emoji }),
          el('span', { class: 'nt-animal-nome', text: a.nome })
        ])));
        esperar(ouvir, 400);
      }

      function escolher(a, botao) {
        if (bloqueado) return;
        if (a.id === atual.id) {
          bloqueado = true;
          if (erros === 0) perfeitas++;
          barra.marcar(ronda, erros === 0 ? 'certo' : 'meio');
          C.som('certo');
          botao.classList.add('certo');
          mensagem.textContent = elogio() + ' ' + a.artigo + ' ' + a.nome.toLowerCase() + ' faz ' + a.som;
          mensagem.className = 'mensagem certo';
          esperar(() => S.tocar(a.id), 450);
          esperar(() => {
            ronda++;
            if (ronda >= RONDAS_SONS) terminar(); else novaRonda();
          }, 2300);
        } else {
          erros++;
          C.som('errado');
          botao.classList.add('errado');
          botao.disabled = true;
          mensagem.textContent = 'Não é ' + (a.artigo === 'A' ? 'a ' : 'o ') + a.nome.toLowerCase() + '. Ouve outra vez!';
          mensagem.className = 'mensagem errado';
          pista.textContent = 'Pista: faz «' + atual.som + '»';
          esperar(ouvir, 700);
        }
      }

      function terminar() {
        limparTempos();
        const estrelas = perfeitas >= 7 ? 3 : perfeitas >= 5 ? 2 : 1;
        C.guardar('sons-animais:' + nivel.id, estrelas);
        C.ecraFinal(ecra, {
          estrelas,
          mensagem: 'Acertaste ' + perfeitas + ' de ' + RONDAS_SONS + ' à primeira.',
          aoRepetir: () => { S.preparar(); jogar(nivel); },
          aoVoltar: menu
        });
      }

      novaRonda();
    }

    menu();
    return limparTempos;
  }

  App.registarJogo({
    id: 'sons-animais',
    categoria: 'natureza',
    nome: 'Sons dos animais',
    icone: '🐮',
    cor: 'laranja',
    descricao: 'Quem faz este som?',
    iniciar: iniciarSons
  });

  // ===== Onde vivem? =====
  const HABITATS = {
    quinta: { onde: 'na quinta', nome: 'Quinta', emoji: '🏡', classe: 'hab-quinta' },
    mar: { onde: 'no mar', nome: 'Mar', emoji: '🌊', classe: 'hab-mar' },
    selva: { onde: 'na selva', nome: 'Selva', emoji: '🌴', classe: 'hab-selva' },
    polo: { onde: 'no gelo', nome: 'Gelo', emoji: '🧊', classe: 'hab-polo' },
    floresta: { onde: 'na floresta', nome: 'Floresta', emoji: '🌲', classe: 'hab-floresta' }
  };
  const MORADORES = [
    ['quinta', '🐄', 'Vaca'], ['quinta', '🐖', 'Porco'], ['quinta', '🐑', 'Ovelha'], ['quinta', '🐓', 'Galo'],
    ['quinta', '🐴', 'Cavalo'], ['quinta', '🦆', 'Pato'], ['quinta', '🐇', 'Coelho'],
    ['mar', '🐟', 'Peixe'], ['mar', '🐙', 'Polvo'], ['mar', '🦈', 'Tubarão'], ['mar', '🐬', 'Golfinho'],
    ['mar', '🐳', 'Baleia'], ['mar', '🦀', 'Caranguejo'], ['mar', '🐠', 'Peixe-palhaço'],
    ['selva', '🐒', 'Macaco'], ['selva', '🦜', 'Papagaio'], ['selva', '🐅', 'Tigre'], ['selva', '🦍', 'Gorila'],
    ['selva', '🐊', 'Crocodilo'], ['selva', '🐘', 'Elefante'],
    ['polo', '🐧', 'Pinguim'], ['polo', '🐻‍❄️', 'Urso-polar'], ['polo', '🦭', 'Foca'],
    ['floresta', '🦊', 'Raposa'], ['floresta', '🐿️', 'Esquilo'], ['floresta', '🦉', 'Coruja'],
    ['floresta', '🦌', 'Veado'], ['floresta', '🦔', 'Ouriço'], ['floresta', '🐺', 'Lobo']
  ].map(([casa, emoji, nome]) => ({ casa, emoji, nome }));

  const artigo = nome => (/a$/.test(nome) && nome !== 'Gorila') ? 'a' : 'o';

  const NIVEIS_CASAS = [
    { id: 'tres', nome: '3 casas', icone: '🏡', cor: 'verde', descricao: 'Quinta, mar e selva', casas: ['quinta', 'mar', 'selva'] },
    { id: 'cinco', nome: '5 casas', icone: '🧭', cor: 'azul', descricao: 'E também gelo e floresta', casas: ['quinta', 'mar', 'selva', 'polo', 'floresta'] }
  ];
  const RONDAS_CASAS = 10;

  function iniciarCasas(ecra) {
    let temporizadores = [];
    const esperar = (f, ms) => temporizadores.push(setTimeout(f, ms));
    function limparTempos() { temporizadores.forEach(clearTimeout); temporizadores = []; }

    function menu() {
      limparTempos();
      C.escolherNivel(ecra, 'onde-vivem', 'Onde vive cada animal?', NIVEIS_CASAS, jogar);
    }

    function jogar(nivel) {
      limparTempos();
      const possiveis = MORADORES.filter(m => nivel.casas.includes(m.casa));
      // Garante que todas as casas aparecem pelo menos uma vez
      let sorteio = nivel.casas.map(c => C.baralhar(possiveis.filter(m => m.casa === c))[0]);
      sorteio = C.baralhar(sorteio.concat(C.baralhar(possiveis.filter(m => !sorteio.includes(m))).slice(0, RONDAS_CASAS - sorteio.length)));
      let ronda = 0, perfeitas = 0, erros = 0, bloqueado = false, atual = null;

      ecra.replaceChildren();
      const barra = C.barraProgresso(RONDAS_CASAS);
      const ficha = el('button', { class: 'nt-ficha', 'aria-label': 'Animal para arrastar' });
      const nomeAnimal = el('div', { class: 'nt-ficha-nome' });
      const mensagem = el('div', { class: 'mensagem', 'aria-live': 'polite' });
      const casas = el('div', { class: 'nt-casas n' + nivel.casas.length });
      const zonas = {};
      nivel.casas.forEach(id => {
        const h = HABITATS[id];
        const moradores = el('div', { class: 'nt-moradores', 'aria-hidden': 'true' });
        const z = el('button', {
          class: 'nt-casa ' + h.classe, 'data-casa': id, 'aria-label': h.nome,
          onclick: () => responder(id)
        }, [
          el('span', { class: 'nt-casa-emoji', 'aria-hidden': 'true', text: h.emoji }),
          el('span', { class: 'nt-casa-nome', text: h.nome }),
          moradores
        ]);
        z._moradores = moradores;
        zonas[id] = z;
        casas.appendChild(z);
      });

      ecra.appendChild(el('div', { class: 'jogo-natureza' }, [
        barra.el,
        el('div', { class: 'quadro nt-quadro nt-quadro-ficha' }, [
          el('p', { class: 'nt-pergunta', text: 'Arrasta o animal para a sua casa' }),
          ficha,
          nomeAnimal
        ]),
        mensagem,
        casas
      ]));

      // ----- Arrastar -----
      let arrasto = null;
      function casaEm(x, y) {
        // A ficha está por baixo do dedo: procurar a casa que está por trás dela
        const nos = document.elementsFromPoint ? document.elementsFromPoint(x, y) : [document.elementFromPoint(x, y)];
        for (const n of nos) {
          const c = n && n.closest ? n.closest('.nt-casa') : null;
          if (c) return c;
        }
        return null;
      }
      function marcarAlvo(z) {
        Object.values(zonas).forEach(o => o.classList.toggle('alvo', o === z));
      }
      ficha.addEventListener('pointerdown', e => {
        if (bloqueado) return;
        e.preventDefault();
        ficha.setPointerCapture(e.pointerId);
        arrasto = { id: e.pointerId, x: e.clientX, y: e.clientY, moveu: false };
        ficha.classList.add('a-arrastar');
      });
      ficha.addEventListener('pointermove', e => {
        if (!arrasto || e.pointerId !== arrasto.id) return;
        const dx = e.clientX - arrasto.x, dy = e.clientY - arrasto.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) arrasto.moveu = true;
        ficha.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.1)';
        marcarAlvo(casaEm(e.clientX, e.clientY));
      });
      function largar(e) {
        if (!arrasto || e.pointerId !== arrasto.id) return;
        const z = arrasto.moveu ? casaEm(e.clientX, e.clientY) : null;
        arrasto = null;
        ficha.classList.remove('a-arrastar');
        marcarAlvo(null);
        if (z) responder(z.dataset.casa, true);
        else voltarFicha();
      }
      ficha.addEventListener('pointerup', largar);
      ficha.addEventListener('pointercancel', largar);
      function voltarFicha() {
        ficha.style.transition = 'transform 0.25s';
        ficha.style.transform = '';
        setTimeout(() => { ficha.style.transition = ''; }, 260);
      }

      function novaRonda() {
        erros = 0;
        bloqueado = false;
        mensagem.textContent = '';
        mensagem.className = 'mensagem';
        atual = sorteio[ronda];
        ficha.style.transform = '';
        ficha.classList.remove('sair');
        ficha.textContent = atual.emoji;
        ficha.setAttribute('aria-label', atual.nome + ': toca na casa certa ou arrasta');
        nomeAnimal.textContent = atual.nome;
        Object.values(zonas).forEach(z => { z.disabled = false; z.classList.remove('errado', 'certo'); });
      }

      function responder(casa, arrastou) {
        if (bloqueado) return;
        const z = zonas[casa];
        if (casa === atual.casa) {
          bloqueado = true;
          if (erros === 0) perfeitas++;
          barra.marcar(ronda, erros === 0 ? 'certo' : 'meio');
          C.som('certo');
          z.classList.add('certo');
          ficha.classList.add('sair');
          z._moradores.appendChild(el('span', { text: atual.emoji }));
          mensagem.textContent = elogio() + ' ' + (artigo(atual.nome) === 'a' ? 'A ' : 'O ') + atual.nome.toLowerCase() + ' vive ' + HABITATS[casa].onde + '.';
          mensagem.className = 'mensagem certo';
          esperar(() => {
            ronda++;
            if (ronda >= RONDAS_CASAS) terminar(); else novaRonda();
          }, 1300);
        } else {
          erros++;
          C.som('errado');
          if (arrastou) voltarFicha();
          z.classList.remove('errado'); void z.offsetWidth; z.classList.add('errado');
          mensagem.textContent = 'Aí não! Pensa onde vive ' + artigo(atual.nome) + ' ' + atual.nome.toLowerCase() + '.';
          mensagem.className = 'mensagem errado';
        }
      }

      function terminar() {
        limparTempos();
        const estrelas = perfeitas >= 9 ? 3 : perfeitas >= 6 ? 2 : 1;
        C.guardar('onde-vivem:' + nivel.id, estrelas);
        C.ecraFinal(ecra, {
          estrelas,
          mensagem: 'Levaste ' + perfeitas + ' de ' + RONDAS_CASAS + ' animais à primeira.',
          aoRepetir: () => jogar(nivel),
          aoVoltar: menu
        });
      }

      novaRonda();
    }

    menu();
    return limparTempos;
  }

  App.registarJogo({
    id: 'onde-vivem',
    categoria: 'natureza',
    nome: 'Onde vivem?',
    icone: '🏡',
    cor: 'azul',
    descricao: 'Cada animal na sua casa',
    iniciar: iniciarCasas
  });
})();

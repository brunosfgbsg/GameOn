/* Ciência e natureza: Estações do ano.
 *  - Cada coisa na sua estação: em que estação vemos isto?
 *  - A roda das estações: que estação falta na sequência?
 *  - Que roupa levo?: escolhe a roupa certa para o tempo que está.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;

  const ESTACOES = [
    { id: 'primavera', nome: 'Primavera', emoji: '🌸', classe: 'est-primavera' },
    { id: 'verao', nome: 'Verão', emoji: '☀️', classe: 'est-verao' },
    { id: 'outono', nome: 'Outono', emoji: '🍂', classe: 'est-outono' },
    { id: 'inverno', nome: 'Inverno', emoji: '❄️', classe: 'est-inverno' }
  ];
  const porId = id => ESTACOES.find(e => e.id === id);

  const COISAS = [
    ['primavera', '🌷', 'Túlipas a florir'], ['primavera', '🦋', 'Borboletas'], ['primavera', '🐣', 'Pintainhos a nascer'],
    ['primavera', '🌸', 'Árvores em flor'], ['primavera', '🌱', 'Plantas a crescer'], ['primavera', '🐝', 'Abelhas nas flores'],
    ['verao', '🏖️', 'Dia de praia'], ['verao', '🍦', 'Gelados'], ['verao', '🍉', 'Melancia fresquinha'],
    ['verao', '🩱', 'Fato de banho'], ['verao', '🕶️', 'Óculos de sol'], ['verao', '🏊', 'Nadar na piscina'], ['verao', '🌻', 'Girassóis'],
    ['outono', '🍂', 'Folhas a cair'], ['outono', '🌰', 'Castanhas assadas'], ['outono', '🍄', 'Cogumelos no bosque'],
    ['outono', '🎃', 'Abóboras'], ['outono', '🍇', 'Vindimas'], ['outono', '🍁', 'Folhas vermelhas'],
    ['inverno', '⛄', 'Boneco de neve'], ['inverno', '🧣', 'Cachecol'], ['inverno', '🎄', 'Natal'],
    ['inverno', '🧤', 'Luvas'], ['inverno', '🔥', 'Lareira acesa'], ['inverno', '🎿', 'Esquiar na neve']
  ].map(([estacao, emoji, nome]) => ({ estacao, emoji, nome }));

  const TEMPOS = [
    {
      id: 'calor', emoji: '☀️', nome: 'Dia de calor na praia', classe: 'est-verao',
      certas: [['🩱', 'Fato de banho'], ['🕶️', 'Óculos de sol'], ['👒', 'Chapéu'], ['🩴', 'Chinelos']]
    },
    {
      id: 'neve', emoji: '⛄', nome: 'Dia de neve', classe: 'est-inverno',
      certas: [['🧥', 'Casaco'], ['🧣', 'Cachecol'], ['🧤', 'Luvas'], ['🥾', 'Botas']]
    },
    {
      id: 'chuva', emoji: '🌧️', nome: 'Dia de chuva', classe: 'est-outono',
      certas: [['☂️', 'Guarda-chuva'], ['🥾', 'Botas'], ['🧥', 'Casaco']]
    }
  ];

  const NIVEIS = [
    { id: 'coisas', nome: 'Cada coisa na sua estação', icone: '🍂', cor: 'laranja', descricao: 'Em que estação é?' },
    { id: 'roda', nome: 'A roda das estações', icone: '🔄', cor: 'verde', descricao: 'Que estação falta?' },
    { id: 'roupa', nome: 'Que roupa levo?', icone: '🧣', cor: 'azul', descricao: 'Veste-te para o tempo' }
  ];

  const ELOGIOS = ['Muito bem!', 'Boa!', 'Isso mesmo!', 'Fantástico!', 'Acertaste!'];
  const elogio = () => ELOGIOS[C.aleatorio(0, ELOGIOS.length - 1)];

  function botaoEstacao(e, aoTocar) {
    return el('button', { class: 'nt-estacao ' + e.classe, 'aria-label': e.nome, onclick: ev => aoTocar(e, ev.currentTarget) }, [
      el('span', { class: 'nt-estacao-emoji', 'aria-hidden': 'true', text: e.emoji }),
      el('span', { class: 'nt-estacao-nome', text: e.nome })
    ]);
  }

  function iniciar(ecra) {
    let temporizadores = [];
    const esperar = (f, ms) => temporizadores.push(setTimeout(f, ms));
    function limparTempos() { temporizadores.forEach(clearTimeout); temporizadores = []; }

    function menu() {
      limparTempos();
      C.escolherNivel(ecra, 'estacoes', 'Vamos conhecer as estações do ano!', NIVEIS, n => {
        if (n.id === 'coisas') jogarCoisas(n);
        else if (n.id === 'roda') jogarRoda(n);
        else jogarRoupa(n);
      });
    }

    // Esqueleto comum: rondas, barra, mensagem e ecrã final
    function rondas(nivel, total, montar, minimos) {
      limparTempos();
      let ronda = 0, perfeitas = 0;
      ecra.replaceChildren();
      const barra = C.barraProgresso(total);
      const quadro = el('div', { class: 'quadro nt-quadro' });
      const mensagem = el('div', { class: 'mensagem', 'aria-live': 'polite' });
      const zona = el('div', { class: 'nt-zona' });
      ecra.appendChild(el('div', { class: 'jogo-natureza' }, [barra.el, quadro, mensagem, zona]));

      const api = {
        quadro, zona,
        certo(texto, semErros) {
          if (semErros) perfeitas++;
          barra.marcar(ronda, semErros ? 'certo' : 'meio');
          C.som('certo');
          mensagem.textContent = texto;
          mensagem.className = 'mensagem certo';
          esperar(() => {
            ronda++;
            if (ronda >= total) terminar(); else seguinte();
          }, 1600);
        },
        errado(texto) {
          C.som('errado');
          mensagem.textContent = texto;
          mensagem.className = 'mensagem errado';
        }
      };
      function seguinte() {
        mensagem.textContent = '';
        mensagem.className = 'mensagem';
        quadro.replaceChildren();
        zona.replaceChildren();
        montar(api, ronda);
      }
      function terminar() {
        limparTempos();
        const estrelas = perfeitas >= minimos[0] ? 3 : perfeitas >= minimos[1] ? 2 : 1;
        C.guardar('estacoes:' + nivel.id, estrelas);
        C.ecraFinal(ecra, {
          estrelas,
          mensagem: 'Acertaste ' + perfeitas + ' de ' + total + ' à primeira.',
          aoRepetir: () => menuNivel(nivel),
          aoVoltar: menu
        });
      }
      seguinte();
    }
    function menuNivel(n) {
      if (n.id === 'coisas') jogarCoisas(n);
      else if (n.id === 'roda') jogarRoda(n);
      else jogarRoupa(n);
    }

    // ----- Cada coisa na sua estação -----
    function jogarCoisas(nivel) {
      const RONDAS = 10;
      // Pelo menos duas coisas de cada estação
      let sorteio = [];
      ESTACOES.forEach(e => { sorteio = sorteio.concat(C.baralhar(COISAS.filter(c => c.estacao === e.id)).slice(0, 2)); });
      sorteio = C.baralhar(sorteio.concat(C.baralhar(COISAS.filter(c => !sorteio.includes(c))).slice(0, RONDAS - sorteio.length)));

      rondas(nivel, RONDAS, (api, r) => {
        const coisa = sorteio[r];
        let erros = 0, feito = false;
        api.quadro.append(
          el('p', { class: 'nt-pergunta', text: 'Em que estação do ano?' }),
          el('div', { class: 'nt-coisa', 'aria-hidden': 'true', text: coisa.emoji }),
          el('div', { class: 'nt-coisa-nome', text: coisa.nome })
        );
        const grelha = el('div', { class: 'nt-estacoes' });
        ESTACOES.forEach(e => grelha.appendChild(botaoEstacao(e, (est, b) => {
          if (feito || b.disabled) return;
          if (est.id === coisa.estacao) {
            feito = true;
            b.classList.add('certo');
            api.certo(elogio() + ' ' + coisa.nome + ': ' + est.nome + ' ' + est.emoji, erros === 0);
          } else {
            erros++;
            b.classList.add('errado');
            b.disabled = true;
            api.errado('Hum… pensa outra vez!');
          }
        })));
        api.zona.appendChild(grelha);
      }, [9, 6]);
    }

    // ----- A roda das estações -----
    function jogarRoda(nivel) {
      const RONDAS = 8;
      rondas(nivel, RONDAS, (api, r) => {
        const inicio = C.aleatorio(0, 3);
        const falta = r < 4 ? 3 : C.aleatorio(0, 3); // primeiro "qual vem a seguir?", depois em qualquer lugar
        const seq = [0, 1, 2, 3].map(i => ESTACOES[(inicio + i) % 4]);
        const certa = seq[falta];
        let erros = 0, feito = false;

        const linha = el('div', { class: 'nt-roda' });
        const casas = seq.map((e, i) => {
          const c = i === falta
            ? el('div', { class: 'nt-roda-casa vazia', text: '?' })
            : el('div', { class: 'nt-roda-casa ' + e.classe }, [
              el('span', { class: 'nt-estacao-emoji', 'aria-hidden': 'true', text: e.emoji }),
              el('span', { class: 'nt-estacao-nome', text: e.nome })
            ]);
          linha.appendChild(c);
          if (i < 3) linha.appendChild(el('span', { class: 'nt-roda-seta', 'aria-hidden': 'true', text: '➜' }));
          return c;
        });
        api.quadro.append(
          el('p', { class: 'nt-pergunta', text: falta === 3 ? 'Que estação vem a seguir?' : 'Que estação falta?' }),
          linha,
          el('p', { class: 'nt-nota', text: 'Depois do Inverno, a roda volta à Primavera 🔄' })
        );
        const grelha = el('div', { class: 'nt-estacoes' });
        C.baralhar(ESTACOES).forEach(e => grelha.appendChild(botaoEstacao(e, (est, b) => {
          if (feito || b.disabled) return;
          if (est.id === certa.id) {
            feito = true;
            b.classList.add('certo');
            const casa = casas[falta];
            casa.className = 'nt-roda-casa ' + est.classe + ' resolvida';
            casa.replaceChildren(
              el('span', { class: 'nt-estacao-emoji', 'aria-hidden': 'true', text: est.emoji }),
              el('span', { class: 'nt-estacao-nome', text: est.nome })
            );
            api.certo(elogio(), erros === 0);
          } else {
            erros++;
            b.classList.add('errado');
            b.disabled = true;
            api.errado(seq.includes(est) && est !== certa ? 'Essa já lá está!' : 'Ainda não. Segue as setas!');
          }
        })));
        api.zona.appendChild(grelha);
      }, [7, 5]);
    }

    // ----- Que roupa levo? -----
    function jogarRoupa(nivel) {
      const RONDAS = 6;
      const sorteio = C.baralhar(TEMPOS.concat(TEMPOS));
      rondas(nivel, RONDAS, (api, r) => {
        const tempo = sorteio[r];
        const certas = tempo.certas.map(([emoji, nome]) => ({ emoji, nome, certa: true }));
        const emojisCertos = certas.map(c => c.emoji);
        const outras = [];
        TEMPOS.filter(t => t !== tempo).forEach(t => t.certas.forEach(([emoji, nome]) => {
          if (!emojisCertos.includes(emoji) && !outras.some(o => o.emoji === emoji)) outras.push({ emoji, nome, certa: false });
        }));
        const pecas = C.baralhar(certas.concat(C.baralhar(outras).slice(0, 8 - certas.length)));
        let erros = 0, faltam = certas.length;

        const mala = el('div', { class: 'nt-mala', 'aria-label': 'O que já levas' });
        api.quadro.className = 'quadro nt-quadro ' + tempo.classe + '-fundo';
        api.quadro.append(
          el('div', { class: 'nt-tempo' }, [
            el('span', { class: 'nt-coisa pequeno', 'aria-hidden': 'true', text: tempo.emoji }),
            el('span', { class: 'nt-coisa-nome', text: tempo.nome })
          ]),
          el('p', { class: 'nt-pergunta', text: 'Escolhe ' + certas.length + ' coisas para levar' }),
          el('div', { class: 'nt-boneco' }, [el('span', { 'aria-hidden': 'true', text: '🧒' }), mala])
        );
        const grelha = el('div', { class: 'nt-roupas' });
        pecas.forEach(p => grelha.appendChild(el('button', {
          class: 'nt-roupa', 'aria-label': p.nome,
          onclick: ev => {
            const b = ev.currentTarget;
            if (b.disabled || faltam === 0) return;
            b.disabled = true;
            if (p.certa) {
              b.classList.add('certo');
              mala.appendChild(el('span', { text: p.emoji }));
              faltam--;
              if (faltam === 0) api.certo(elogio() + ' Já tens tudo para o ' + tempo.nome.toLowerCase() + '!', erros === 0);
              else { C.som('toque'); }
            } else {
              erros++;
              b.classList.add('errado');
              api.errado(p.nome + '? Não combina com este tempo!');
            }
          }
        }, [
          el('span', { class: 'nt-roupa-emoji', 'aria-hidden': 'true', text: p.emoji }),
          el('span', { class: 'nt-roupa-nome', text: p.nome })
        ])));
        api.zona.appendChild(grelha);
      }, [5, 3]);
    }

    menu();
    return limparTempos;
  }

  App.registarJogo({
    id: 'estacoes',
    categoria: 'natureza',
    nome: 'Estações do ano',
    icone: '🌸',
    cor: 'rosa',
    descricao: 'Primavera, verão, outono e inverno',
    iniciar
  });
})();

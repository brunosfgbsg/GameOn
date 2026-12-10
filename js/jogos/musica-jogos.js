/* Música: jogos com regras.
 *  - Repete a música: o xilofone toca uma sequência que vai crescendo e a criança repete-a.
 *  - Canções: tocar canções tradicionais (domínio público) seguindo as barras que se acendem.
 *  - Agudo ou grave: ouvir e dizer se o som é agudo ou grave, ou se a música sobe ou desce.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const M = window.MusicaInstr;

  function controlador() {
    let timers = [];
    return {
      depois(ms, fn) { const t = setTimeout(fn, ms); timers.push(t); return t; },
      limpar() { timers.forEach(clearTimeout); timers = []; }
    };
  }

  function coracoes(n, max) {
    let s = '';
    for (let i = 0; i < max; i++) s += i < n ? '❤️' : '🤍';
    return s;
  }

  // ===================== Repete a música =====================
  const NIVEIS_REPETE = [
    { id: 'n1', nome: 'Nível 1', icone: '🐣', cor: 'verde', descricao: '4 barras', barras: [0, 2, 4, 7], meta: 5, passo: 700 },
    { id: 'n2', nome: 'Nível 2', icone: '🐥', cor: 'azul', descricao: '6 barras', barras: [0, 1, 2, 4, 5, 7], meta: 7, passo: 600 },
    { id: 'n3', nome: 'Nível 3', icone: '🦅', cor: 'roxo', descricao: '8 barras', barras: [0, 1, 2, 3, 4, 5, 6, 7], meta: 9, passo: 500 }
  ];

  function iniciarRepete(ecra) {
    if (window.Musica) Musica.pausar(true);
    const ctl = controlador();
    let limparTeclado = null;

    function escolher() {
      ctl.limpar();
      if (limparTeclado) { limparTeclado(); limparTeclado = null; }
      C.escolherNivel(ecra, 'repete', 'Ouve e repete a música!', NIVEIS_REPETE, jogar);
    }

    function jogar(nivel) {
      ctl.limpar();
      const VIDAS = 3;
      let vidas = VIDAS, erros = 0, seq = [], pos = 0, vezDaCrianca = false;

      const estado = el('p', { class: 'mus-estado', text: 'Ouve com atenção… 👂' });
      const vidasEl = el('span', { class: 'mus-vidas', 'aria-label': vidas + ' vidas', text: coracoes(vidas, VIDAS) });
      const barra = C.barraProgresso(nivel.meta);
      const xilo = M.criarXilofone({ barras: nivel.barras, aoTocar: carregou });
      xilo.el.classList.add('bloqueado');
      const btnOuvir = el('button', { class: 'mus-btn cor-azul', text: '👂 Ouvir outra vez', onclick: () => mostrar() });

      ecra.replaceChildren(el('div', { class: 'mus-jogo' }, [
        el('div', { class: 'mus-topo' }, [barra.el, vidasEl]),
        estado, xilo.el,
        el('div', { class: 'mus-gravador' }, [btnOuvir])
      ]));
      limparTeclado = M.ligarTecladoFisico(xilo.teclas, t => {
        if (xilo.el.classList.contains('bloqueado')) return;
        const midi = Number(t.dataset.nota);
        M.tocarNota(midi, 'xilofone'); M.acender(t); carregou(midi);
      });

      function novaNota() {
        let m;
        do { m = M.BARRAS[nivel.barras[C.aleatorio(0, nivel.barras.length - 1)]].midi; }
        while (seq.length >= 2 && m === seq[seq.length - 1] && m === seq[seq.length - 2]);
        seq.push(m);
      }

      function mostrar() {
        ctl.limpar();
        vezDaCrianca = false;
        btnOuvir.disabled = true;
        xilo.el.classList.add('bloqueado');
        estado.textContent = 'Ouve com atenção… 👂';
        estado.className = 'mus-estado';
        const passo = Math.max(330, nivel.passo - seq.length * 15);
        seq.forEach((m, i) => ctl.depois(500 + i * passo, () => xilo.demo(m)));
        ctl.depois(500 + seq.length * passo, () => {
          vezDaCrianca = true; pos = 0;
          btnOuvir.disabled = false;
          xilo.el.classList.remove('bloqueado');
          estado.textContent = 'Agora tu! 👆';
          estado.className = 'mus-estado vez';
        });
      }

      function carregou(midi) {
        if (!vezDaCrianca) return;
        if (midi === seq[pos]) {
          pos++;
          if (pos === seq.length) {
            vezDaCrianca = false;
            xilo.el.classList.add('bloqueado');
            barra.marcar(seq.length - 1, 'certo');
            if (seq.length >= nivel.meta) {
              ctl.depois(500, () => terminar(true));
              return;
            }
            estado.textContent = ['Boa! 🎉', 'Muito bem! ⭐', 'Isso mesmo! 👏'][C.aleatorio(0, 2)];
            estado.className = 'mus-estado certo';
            ctl.depois(700, () => C.som('certo'));
            ctl.depois(1500, () => { novaNota(); mostrar(); });
          }
        } else {
          vezDaCrianca = false;
          xilo.el.classList.add('bloqueado');
          erros++; vidas--;
          vidasEl.textContent = coracoes(vidas, VIDAS);
          vidasEl.setAttribute('aria-label', vidas + ' vidas');
          ctl.depois(250, () => C.som('errado'));
          if (vidas <= 0) { ctl.depois(1000, () => terminar(false)); return; }
          estado.textContent = 'Ups! Ouve outra vez. 👂';
          estado.className = 'mus-estado errado';
          ctl.depois(1300, mostrar);
        }
      }

      function terminar(chegou) {
        const conseguidas = chegou ? seq.length : seq.length - 1;
        const estrelas = chegou ? Math.max(1, 3 - erros) : (conseguidas >= Math.ceil(nivel.meta / 2) ? 1 : 0);
        C.guardar('repete:' + nivel.id, estrelas);
        C.ecraFinal(ecra, {
          estrelas,
          mensagem: chegou
            ? 'Repetiste uma música com ' + seq.length + ' notas!'
            : 'Chegaste a ' + conseguidas + (conseguidas === 1 ? ' nota' : ' notas') + '. Tenta outra vez!',
          aoRepetir: () => jogar(nivel),
          aoVoltar: escolher
        });
        if (limparTeclado) { limparTeclado(); limparTeclado = null; }
      }

      novaNota(); novaNota();
      mostrar();
    }

    escolher();
    return () => { ctl.limpar(); if (limparTeclado) limparTeclado(); if (window.Musica) Musica.pausar(false); };
  }

  // ===================== Canções =====================
  // Notas: [midi, tempos]. Todas tradicionais / domínio público.
  const Dó = 72, Ré = 74, Mi = 76, Fá = 77, Sol = 79, Lá = 81, Si = 83, Dó2 = 84, Ré2 = 86, Mi2 = 88;
  const CANCOES = [
    {
      id: 'estrelinha', nome: 'Brilha, brilha, estrelinha', icone: '⭐', cor: 'azul', bpm: 100,
      notas: [[Dó, 1], [Dó, 1], [Sol, 1], [Sol, 1], [Lá, 1], [Lá, 1], [Sol, 2],
        [Fá, 1], [Fá, 1], [Mi, 1], [Mi, 1], [Ré, 1], [Ré, 1], [Dó, 2],
        [Sol, 1], [Sol, 1], [Fá, 1], [Fá, 1], [Mi, 1], [Mi, 1], [Ré, 2],
        [Sol, 1], [Sol, 1], [Fá, 1], [Fá, 1], [Mi, 1], [Mi, 1], [Ré, 2],
        [Dó, 1], [Dó, 1], [Sol, 1], [Sol, 1], [Lá, 1], [Lá, 1], [Sol, 2],
        [Fá, 1], [Fá, 1], [Mi, 1], [Mi, 1], [Ré, 1], [Ré, 1], [Dó, 2]]
    },
    {
      id: 'alegria', nome: 'Hino da Alegria', icone: '😊', cor: 'verde', bpm: 110,
      notas: [[Mi, 1], [Mi, 1], [Fá, 1], [Sol, 1], [Sol, 1], [Fá, 1], [Mi, 1], [Ré, 1],
        [Dó, 1], [Dó, 1], [Ré, 1], [Mi, 1], [Mi, 1.5], [Ré, 0.5], [Ré, 2],
        [Mi, 1], [Mi, 1], [Fá, 1], [Sol, 1], [Sol, 1], [Fá, 1], [Mi, 1], [Ré, 1],
        [Dó, 1], [Dó, 1], [Ré, 1], [Mi, 1], [Ré, 1.5], [Dó, 0.5], [Dó, 2]]
    },
    {
      id: 'joao', nome: 'Irmão João', icone: '🔔', cor: 'laranja', bpm: 110,
      notas: [[Sol, 1], [Lá, 1], [Si, 1], [Sol, 1], [Sol, 1], [Lá, 1], [Si, 1], [Sol, 1],
        [Si, 1], [Dó2, 1], [Ré2, 2], [Si, 1], [Dó2, 1], [Ré2, 2],
        [Ré2, 0.5], [Mi2, 0.5], [Ré2, 0.5], [Dó2, 0.5], [Si, 1], [Sol, 1],
        [Ré2, 0.5], [Mi2, 0.5], [Ré2, 0.5], [Dó2, 0.5], [Si, 1], [Sol, 1],
        [Sol, 1], [Ré, 1], [Sol, 2], [Sol, 1], [Ré, 1], [Sol, 2]]
    },
    {
      id: 'sinos', nome: 'Sinos de Natal', icone: '🎄', cor: 'rosa', bpm: 130,
      notas: [[Mi, 1], [Mi, 1], [Mi, 2], [Mi, 1], [Mi, 1], [Mi, 2],
        [Mi, 1], [Sol, 1], [Dó, 1.5], [Ré, 0.5], [Mi, 4],
        [Fá, 1], [Fá, 1], [Fá, 1.5], [Fá, 0.5], [Fá, 1], [Mi, 1], [Mi, 1], [Mi, 0.5], [Mi, 0.5],
        [Mi, 1], [Ré, 1], [Ré, 1], [Mi, 1], [Ré, 2], [Sol, 2],
        [Mi, 1], [Mi, 1], [Mi, 2], [Mi, 1], [Mi, 1], [Mi, 2],
        [Mi, 1], [Sol, 1], [Dó, 1.5], [Ré, 0.5], [Mi, 4],
        [Fá, 1], [Fá, 1], [Fá, 1.5], [Fá, 0.5], [Fá, 1], [Mi, 1], [Mi, 1], [Mi, 0.5], [Mi, 0.5],
        [Sol, 1], [Sol, 1], [Fá, 1], [Ré, 1], [Dó, 4]]
    }
  ].map(c => Object.assign(c, { descricao: c.notas.length + ' notas' }));

  function iniciarCancoes(ecra) {
    if (window.Musica) Musica.pausar(true);
    const ctl = controlador();
    let limparTeclado = null;

    function escolher() {
      ctl.limpar();
      if (limparTeclado) { limparTeclado(); limparTeclado = null; }
      C.escolherNivel(ecra, 'cancoes', 'Escolhe uma canção:', CANCOES, jogar);
    }

    function jogar(cancao) {
      ctl.limpar();
      let pos = 0, erros = 0, aOuvir = false;
      const cor = midi => (M.BARRAS.find(b => b.midi === midi) || {}).cor || '#999';

      const pauta = el('div', { class: 'mus-pauta', 'aria-hidden': 'true' });
      const bolas = cancao.notas.map(([m, d]) => {
        const b = el('span', { class: 'mus-bola' + (d >= 2 ? ' longa' : d < 1 ? ' curta' : ''), style: '--cor:' + cor(m), text: M.nomeNota(m) });
        pauta.appendChild(b);
        return b;
      });
      const estado = el('p', { class: 'mus-estado', text: 'Toca na barra que brilha! ✨' });
      const xilo = M.criarXilofone({ aoTocar: carregou });
      const btnOuvir = el('button', { class: 'mus-btn cor-azul', text: '👂 Ouvir a canção', onclick: ouvir });
      const btnInicio = el('button', { class: 'mus-btn cor-laranja', text: '⏮️ Do início', onclick: () => { pararOuvir(); pos = 0; marcar(); } });

      ecra.replaceChildren(el('div', { class: 'mus-jogo' }, [
        el('h2', { class: 'mus-titulo-cancao', text: cancao.icone + ' ' + cancao.nome }),
        pauta, estado, xilo.el,
        el('div', { class: 'mus-gravador' }, [btnOuvir, btnInicio])
      ]));
      limparTeclado = M.ligarTecladoFisico(xilo.teclas, t => {
        const midi = Number(t.dataset.nota);
        M.tocarNota(midi, 'xilofone'); M.acender(t); carregou(midi);
      });

      function marcar() {
        bolas.forEach((b, i) => {
          b.classList.toggle('feita', i < pos);
          b.classList.toggle('atual', i === pos);
        });
        xilo.teclas.forEach(t => t.classList.remove('proxima'));
        if (pos < cancao.notas.length && !aOuvir) {
          const t = xilo.tecla(cancao.notas[pos][0]);
          if (t) t.classList.add('proxima');
        }
        const atual = bolas[Math.min(pos, bolas.length - 1)];
        if (atual) pauta.scrollTo({ left: atual.offsetLeft - pauta.clientWidth / 2 + atual.offsetWidth / 2, behavior: 'smooth' });
      }

      function carregou(midi) {
        if (aOuvir) pararOuvir();
        if (pos >= cancao.notas.length) return;
        if (midi === cancao.notas[pos][0]) {
          pos++;
          estado.textContent = pos === 1 ? 'Isso! Continua… 🎶' : estado.textContent;
          marcar();
          if (pos === cancao.notas.length) ctl.depois(900, terminar);
        } else {
          erros++;
          const t = xilo.tecla(cancao.notas[pos][0]);
          if (t) M.acender(t, 'abana', 500);
        }
      }

      function pararOuvir() {
        ctl.limpar();
        aOuvir = false;
        btnOuvir.textContent = '👂 Ouvir a canção';
        bolas.forEach(b => b.classList.remove('a-tocar'));
        marcar();
      }

      function ouvir() {
        if (aOuvir) return pararOuvir();
        aOuvir = true;
        btnOuvir.textContent = '⏹️ Parar';
        marcar();
        const tempo = 60000 / cancao.bpm;
        let t = 300;
        cancao.notas.forEach(([m, d], i) => {
          ctl.depois(t, () => {
            xilo.demo(m);
            bolas.forEach(b => b.classList.remove('a-tocar'));
            bolas[i].classList.add('a-tocar');
            pauta.scrollTo({ left: bolas[i].offsetLeft - pauta.clientWidth / 2, behavior: 'smooth' });
          });
          t += d * tempo;
        });
        ctl.depois(t + 400, pararOuvir);
      }

      function terminar() {
        const estrelas = erros <= 2 ? 3 : erros <= 6 ? 2 : 1;
        C.guardar('cancoes:' + cancao.id, estrelas);
        if (limparTeclado) { limparTeclado(); limparTeclado = null; }
        C.ecraFinal(ecra, {
          estrelas,
          mensagem: 'Tocaste "' + cancao.nome + '"! 🎶',
          aoRepetir: () => jogar(cancao),
          aoVoltar: escolher
        });
      }

      marcar();
    }

    escolher();
    return () => { ctl.limpar(); if (limparTeclado) limparTeclado(); if (window.Musica) Musica.pausar(false); };
  }

  // ===================== Agudo ou grave =====================
  const NIVEIS_OUVIDO = [
    { id: 'n1', nome: 'Agudo ou grave?', icone: '🐘', cor: 'verde', descricao: 'Um som de cada vez', tipo: 'um' },
    { id: 'n2', nome: 'Sobe ou desce?', icone: '🚀', cor: 'azul', descricao: 'Dois sons', tipo: 'dois', min: 5, max: 12 },
    { id: 'n3', nome: 'Ouvido de ouro', icone: '👂', cor: 'roxo', descricao: 'Sons muito parecidos', tipo: 'dois', min: 1, max: 4 }
  ];
  const RONDAS = 8;

  function iniciarOuvido(ecra) {
    if (window.Musica) Musica.pausar(true);
    const ctl = controlador();

    function escolher() {
      ctl.limpar();
      C.escolherNivel(ecra, 'ouvido', 'Escuta bem os sons:', NIVEIS_OUVIDO, jogar);
    }

    function jogar(nivel) {
      ctl.limpar();
      let ronda = 0, erros = 0, resposta = null, notas = [], podeResponder = false;
      const opcoes = nivel.tipo === 'um'
        ? [{ id: 'grave', icone: '🐘', nome: 'Grave' }, { id: 'agudo', icone: '🐦', nome: 'Agudo' }]
        : [{ id: 'desce', icone: '⬇️', nome: 'Desce' }, { id: 'sobe', icone: '⬆️', nome: 'Sobe' }];
      const pergunta = nivel.tipo === 'um' ? 'O som é grave ou agudo?' : 'A música sobe ou desce?';

      const barra = C.barraProgresso(RONDAS);
      const estado = el('p', { class: 'mus-estado', text: pergunta });
      const altifalante = el('button', { class: 'mus-altifalante', 'aria-label': 'Ouvir outra vez', text: '🔊', onclick: () => tocarRonda() });
      const botoes = opcoes.map(o => el('button', {
        class: 'mus-resposta resp-' + o.id,
        onclick: () => responder(o.id, botoes[opcoes.indexOf(o)])
      }, [el('span', { class: 'mus-resposta-icone', 'aria-hidden': 'true', text: o.icone }), el('span', { text: o.nome })]));

      ecra.replaceChildren(el('div', { class: 'mus-jogo' }, [
        el('div', { class: 'mus-topo' }, [barra.el]),
        estado, altifalante,
        el('div', { class: 'mus-respostas' }, botoes)
      ]));

      function novaRonda() {
        botoes.forEach(b => b.classList.remove('certo', 'errado'));
        estado.textContent = pergunta;
        estado.className = 'mus-estado';
        if (nivel.tipo === 'um') {
          resposta = Math.random() < 0.5 ? 'grave' : 'agudo';
          notas = [resposta === 'grave' ? C.aleatorio(40, 52) : C.aleatorio(82, 94)];
        } else {
          resposta = Math.random() < 0.5 ? 'desce' : 'sobe';
          const salto = C.aleatorio(nivel.min, nivel.max);
          const base = C.aleatorio(62, 76);
          notas = resposta === 'sobe' ? [base, base + salto] : [base + salto, base];
        }
        tocarRonda();
      }

      function tocarRonda() {
        podeResponder = true;
        altifalante.classList.remove('toca'); void altifalante.offsetWidth; altifalante.classList.add('toca');
        notas.forEach((m, i) => M.tocarNota(m, 'piano', 0.15 + i * 0.75));
      }

      function responder(id, botao) {
        if (!podeResponder) return;
        if (id === resposta) {
          podeResponder = false;
          botao.classList.add('certo');
          barra.marcar(ronda, 'certo');
          estado.textContent = 'Boa! 🎉';
          estado.className = 'mus-estado certo';
          C.som('certo');
          ronda++;
          ctl.depois(1100, () => ronda >= RONDAS ? terminar() : novaRonda());
        } else {
          erros++;
          botao.classList.add('errado');
          barra.marcar(ronda, 'meio');
          estado.textContent = 'Ouve outra vez… 👂';
          estado.className = 'mus-estado errado';
          C.som('errado');
          ctl.depois(900, () => { botao.classList.remove('errado'); tocarRonda(); });
        }
      }

      function terminar() {
        const estrelas = erros <= 1 ? 3 : erros <= 3 ? 2 : 1;
        C.guardar('ouvido:' + nivel.id, estrelas);
        C.ecraFinal(ecra, {
          estrelas,
          mensagem: erros === 0 ? 'Acertaste em tudo! Que ouvido! 👂✨' : 'Acertaste ' + RONDAS + ' sons com ' + erros + (erros === 1 ? ' engano.' : ' enganos.'),
          aoRepetir: () => jogar(nivel),
          aoVoltar: escolher
        });
      }

      ctl.depois(300, novaRonda);
    }

    escolher();
    return () => { ctl.limpar(); if (window.Musica) Musica.pausar(false); };
  }

  App.registarJogo({
    id: 'repete', categoria: 'musica', nome: 'Repete a música', icone: '🔁', cor: 'roxo',
    descricao: 'Ouve e toca igual', iniciar: iniciarRepete
  });
  App.registarJogo({
    id: 'cancoes', categoria: 'musica', nome: 'Canções', icone: '🎶', cor: 'verde',
    descricao: 'Segue as barras que brilham', iniciar: iniciarCancoes
  });
  App.registarJogo({
    id: 'ouvido', categoria: 'musica', nome: 'Agudo ou grave', icone: '👂', cor: 'rosa',
    descricao: 'Treina o ouvido', iniciar: iniciarOuvido
  });
})();

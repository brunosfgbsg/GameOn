/* Música: jogos de audição, cada um com vários níveis de dificuldade crescente.
 *  - Agudo ou grave: um som (muito diferente, depois mais perto), qual de dois/três sons é o mais agudo.
 *  - Sobe ou desce: saltos grandes até meio tom, "fica igual", desenhos de melodias (montanha, vale…).
 *  - Encontra a nota: ouve uma nota e toca a barra certa no xilofone (2 até 8 barras).
 *  - Igual ou diferente: duas pequenas melodias, são iguais?
 *  - Conta as notas: quantas notas ouviste?
 *  - Que instrumento é?: piano, flauta, robô, xilofone, sino, guitarra, tambor.
 *  - Forte ou suave, rápido ou lento.
 * Todos usam o mesmo "motor" de perguntas (jogoOuvido) e os sons de MusicaInstr.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const M = window.MusicaInstr;
  const ale = C.aleatorio;
  const escolhe = lista => lista[ale(0, lista.length - 1)];
  const RONDAS = 8;

  // ===== Motor comum =====
  // jogo: { id, texto, niveis: [{ id, nome, icone, cor, descricao, gerar(), xilofone?: [indices], rondas? }] }
  // gerar() devolve { pergunta, sons: [{ m, t, instr, vol }], resposta, opcoes?: [{ id, icone, nome }], luzes?: [[indiceOpcao, t]] }
  function jogoOuvido(jogo) {
    return function iniciar(ecra) {
      if (window.Musica) Musica.pausar(true);
      let timers = [];
      const depois = (ms, fn) => { const t = setTimeout(fn, ms); timers.push(t); };
      const limpar = () => { timers.forEach(clearTimeout); timers = []; };

      function escolher() {
        limpar();
        C.escolherNivel(ecra, jogo.id, jogo.texto, jogo.niveis, jogar);
      }

      function jogar(nivel) {
        limpar();
        const total = nivel.rondas || RONDAS;
        let ronda = 0, erros = 0, atual = null, podeResponder = false, botoes = [];

        const barra = C.barraProgresso(total);
        const estado = el('p', { class: 'mus-estado' });
        const altifalante = el('button', { class: 'mus-altifalante', 'aria-label': 'Ouvir outra vez', text: '🔊', onclick: () => tocar() });
        const respostas = el('div', { class: 'mus-respostas' });
        let xilo = null;
        if (nivel.xilofone) {
          xilo = M.criarXilofone({ barras: nivel.xilofone, aoTocar: midi => responder(String(midi), xilo.tecla(midi)) });
          xilo.el.classList.add('mus-xilo-resposta');
        }
        const filhos = [el('div', { class: 'mus-topo' }, [barra.el]), estado, altifalante, xilo ? xilo.el : respostas];
        if (jogo.extra) filhos.push(jogo.extra(nivel));
        ecra.replaceChildren(el('div', { class: 'mus-jogo mus-ouvido' }, filhos));

        function bloquear(sim) {
          if (xilo) xilo.el.classList.toggle('bloqueado', sim);
          botoes.forEach(b => { b.disabled = sim; });
        }

        function novaRonda() {
          atual = nivel.gerar();
          estado.textContent = atual.pergunta;
          estado.className = 'mus-estado';
          if (!xilo) {
            respostas.replaceChildren();
            respostas.className = 'mus-respostas n' + atual.opcoes.length;
            botoes = atual.opcoes.map(o => {
              const b = el('button', { class: 'mus-resposta resp-' + o.id }, [
                el('span', { class: 'mus-resposta-icone', 'aria-hidden': 'true', text: o.icone }),
                o.nome ? el('span', { text: o.nome }) : null
              ]);
              b.setAttribute('aria-label', o.nome || o.id);
              b.addEventListener('click', () => responder(String(o.id), b));
              respostas.appendChild(b);
              return b;
            });
          }
          tocar();
        }

        function tocar() {
          limpar();
          podeResponder = false;
          bloquear(true);
          altifalante.classList.remove('toca'); void altifalante.offsetWidth; altifalante.classList.add('toca');
          let fimSons = 0;
          atual.sons.forEach(s => {
            M.tocarNota(s.m, s.instr || 'piano', 0.2 + s.t, s.vol);
            fimSons = Math.max(fimSons, s.t);
          });
          (atual.luzes || []).forEach(([i, t]) => depois(200 + t * 1000, () => botoes[i] && M.acender(botoes[i], 'luz', 450)));
          // pode responder logo que o último som começa
          depois(250 + fimSons * 1000, () => { podeResponder = true; bloquear(false); });
        }

        function responder(id, botao) {
          if (!podeResponder) return;
          if (id === String(atual.resposta)) {
            podeResponder = false;
            bloquear(true);
            if (botao) M.acender(botao, 'certo', 1200);
            barra.marcar(ronda, 'certo');
            estado.textContent = escolhe(['Boa! 🎉', 'Muito bem! ⭐', 'Isso mesmo! 👏', 'Que ouvido! 👂']);
            estado.className = 'mus-estado certo';
            depois(xilo ? 450 : 0, () => C.som('certo'));
            ronda++;
            depois(1300, () => ronda >= total ? terminar() : novaRonda());
          } else {
            erros++;
            podeResponder = false;
            bloquear(true);
            if (botao) M.acender(botao, xilo ? 'abana' : 'errado', 700);
            barra.marcar(ronda, 'meio');
            estado.textContent = 'Ouve outra vez… 👂';
            estado.className = 'mus-estado errado';
            if (!xilo) C.som('errado');
            depois(1100, tocar);
          }
        }

        function terminar() {
          const estrelas = erros <= 1 ? 3 : erros <= 3 ? 2 : 1;
          C.guardar(jogo.id + ':' + nivel.id, estrelas);
          C.ecraFinal(ecra, {
            estrelas,
            mensagem: erros === 0 ? 'Acertaste em tudo! Que ouvido! 👂✨' : 'Acertaste ' + total + ' com ' + erros + (erros === 1 ? ' engano.' : ' enganos.'),
            aoRepetir: () => jogar(nivel),
            aoVoltar: escolher
          });
        }

        depois(300, novaRonda);
      }

      escolher();
      return () => { limpar(); if (window.Musica) Musica.pausar(false); };
    };
  }

  // Sons seguidos: notas [midi...] com intervalo de "passo" segundos
  const seguidas = (notas, passo, instr, vol) => notas.map((m, i) => ({ m, t: i * passo, instr, vol }));
  const NUMEROS = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣'];

  // ===== Agudo ou grave =====
  const OP_AG = [{ id: 'grave', icone: '🐘', nome: 'Grave' }, { id: 'agudo', icone: '🐦', nome: 'Agudo' }];
  function umSom(graves, agudos) {
    return () => {
      const r = Math.random() < 0.5 ? 'grave' : 'agudo';
      const m = r === 'grave' ? ale(graves[0], graves[1]) : ale(agudos[0], agudos[1]);
      return { pergunta: 'O som é grave ou agudo?', sons: [{ m, t: 0 }], resposta: r, opcoes: OP_AG };
    };
  }
  function qualMaisAgudo(quantos, min, max, passo) {
    return () => {
      // o mais agudo fica acima dos outros pelo menos "min" meios-tons
      const alto = ale(64, 76);
      let notas;
      do {
        notas = [alto];
        for (let i = 1; i < quantos; i++) notas.push(alto - ale(min, max) * i);
        notas = C.baralhar(notas);
      } while (new Set(notas).size < quantos);
      const maior = notas.indexOf(Math.max(...notas));
      return {
        pergunta: 'Qual é o som mais agudo?',
        sons: seguidas(notas, passo),
        resposta: maior,
        opcoes: notas.map((_, i) => ({ id: i, icone: NUMEROS[i], nome: i === 0 ? 'O primeiro' : i === 1 ? 'O segundo' : 'O terceiro' })),
        luzes: notas.map((_, i) => [i, i * passo])
      };
    };
  }
  const AGUDO = {
    id: 'agudo', texto: 'Agudo ou grave? Escolhe o nível:',
    niveis: [
      { id: 'a1', nome: 'Nível 1', icone: '🐘', cor: 'verde', descricao: 'Muito grave ou muito agudo', gerar: umSom([36, 45], [88, 96]) },
      { id: 'a2', nome: 'Nível 2', icone: '🐦', cor: 'verde', descricao: 'Sons mais perto', gerar: umSom([50, 58], [72, 80]) },
      { id: 'a3', nome: 'Nível 3', icone: '✌️', cor: 'azul', descricao: 'Qual de dois é o mais agudo', gerar: qualMaisAgudo(2, 7, 12, 0.8) },
      { id: 'a4', nome: 'Nível 4', icone: '🎯', cor: 'azul', descricao: 'Dois sons mais parecidos', gerar: qualMaisAgudo(2, 3, 5, 0.7) },
      { id: 'a5', nome: 'Nível 5', icone: '🤏', cor: 'laranja', descricao: 'Dois sons quase iguais', gerar: qualMaisAgudo(2, 1, 2, 0.7) },
      { id: 'a6', nome: 'Nível 6', icone: '🥉', cor: 'roxo', descricao: 'Qual de três é o mais agudo', gerar: qualMaisAgudo(3, 3, 6, 0.7) },
      { id: 'a7', nome: 'Nível 7', icone: '👑', cor: 'rosa', descricao: 'Três sons muito parecidos', gerar: qualMaisAgudo(3, 1, 2, 0.6) }
    ]
  };

  // ===== Sobe ou desce =====
  const OP_SD = [{ id: 'desce', icone: '⬇️', nome: 'Desce' }, { id: 'sobe', icone: '⬆️', nome: 'Sobe' }];
  const OP_SDI = [{ id: 'desce', icone: '⬇️', nome: 'Desce' }, { id: 'igual', icone: '➡️', nome: 'Igual' }, { id: 'sobe', icone: '⬆️', nome: 'Sobe' }];
  function doisSons(min, max, comIgual, instrumentos) {
    return () => {
      const opcoes = comIgual ? OP_SDI : OP_SD;
      const r = escolhe(comIgual ? ['sobe', 'desce', 'igual'] : ['sobe', 'desce']);
      const base = ale(60, 74);
      const salto = r === 'igual' ? 0 : ale(min, max) * (r === 'sobe' ? 1 : -1);
      const instr = instrumentos ? C.baralhar(instrumentos) : ['piano', 'piano'];
      return {
        pergunta: comIgual ? 'Sobe, desce ou fica igual?' : 'O som sobe ou desce?',
        sons: [{ m: base, t: 0, instr: instr[0] }, { m: base + salto, t: 0.75, instr: instr[1] }],
        resposta: r, opcoes
      };
    };
  }
  const OP_DESENHO = [
    { id: 'sobe', icone: '↗️↗️', nome: 'Sobe sempre' },
    { id: 'desce', icone: '↘️↘️', nome: 'Desce sempre' },
    { id: 'montanha', icone: '↗️↘️', nome: 'Sobe e desce' },
    { id: 'vale', icone: '↘️↗️', nome: 'Desce e sobe' }
  ];
  function desenho(min, max, passo, quatro) {
    return () => {
      const op = quatro ? OP_DESENHO : OP_DESENHO.slice(0, 2);
      const r = escolhe(op).id;
      const dir = { sobe: [1, 1], desce: [-1, -1], montanha: [1, -1], vale: [-1, 1] }[r];
      const notas = [ale(62, 72)];
      dir.forEach(d => notas.push(notas[notas.length - 1] + d * ale(min, max)));
      return { pergunta: 'Como anda a música?', sons: seguidas(notas, passo), resposta: r, opcoes: op };
    };
  }
  const SOBE = {
    id: 'sobe-desce', texto: 'Sobe ou desce? Escolhe o nível:',
    niveis: [
      { id: 's1', nome: 'Nível 1', icone: '🚀', cor: 'verde', descricao: 'Saltos grandes', gerar: doisSons(7, 12) },
      { id: 's2', nome: 'Nível 2', icone: '🎈', cor: 'verde', descricao: 'Saltos médios', gerar: doisSons(4, 6) },
      { id: 's3', nome: 'Nível 3', icone: '🐸', cor: 'azul', descricao: 'Saltos pequenos', gerar: doisSons(2, 3) },
      { id: 's4', nome: 'Nível 4', icone: '🐜', cor: 'azul', descricao: 'Meio tom: o mais pequeno', gerar: doisSons(1, 1) },
      { id: 's5', nome: 'Nível 5', icone: '➡️', cor: 'laranja', descricao: 'Sobe, desce ou fica igual', gerar: doisSons(2, 5, true) },
      { id: 's6', nome: 'Nível 6', icone: '🪜', cor: 'laranja', descricao: 'Três notas a subir ou a descer', gerar: desenho(2, 4, 0.55) },
      { id: 's7', nome: 'Nível 7', icone: '⛰️', cor: 'roxo', descricao: 'Montanha ou vale?', gerar: desenho(3, 6, 0.6, true) },
      { id: 's8', nome: 'Nível 8', icone: '🏔️', cor: 'roxo', descricao: 'Montanha ou vale, notas perto', gerar: desenho(1, 2, 0.55, true) },
      { id: 's9', nome: 'Nível 9', icone: '👑', cor: 'rosa', descricao: 'Instrumentos diferentes, quase iguais', gerar: doisSons(1, 2, true, ['flauta', 'robo', 'guitarra', 'xilofone']) }
    ]
  };

  // ===== Encontra a nota (responder no xilofone) =====
  function encontra(indices) {
    return () => {
      const b = M.BARRAS[escolhe(indices)];
      return { pergunta: 'Que barra tocou? Toca nela!', sons: [{ m: b.midi, t: 0, instr: 'xilofone' }], resposta: b.midi };
    };
  }
  function encontraComReferencia(indices) {
    // primeiro toca o Dó (a barra vermelha) como ajuda, depois a nota a descobrir
    return () => {
      const b = M.BARRAS[escolhe(indices.filter(i => i !== 0))];
      return { pergunta: 'Primeiro o Dó, depois… qual?', sons: [{ m: 72, t: 0, instr: 'xilofone' }, { m: b.midi, t: 0.9, instr: 'xilofone' }], resposta: b.midi };
    };
  }
  const ENCONTRA = {
    id: 'encontra-nota', texto: 'Encontra a nota! Escolhe o nível:',
    niveis: [
      { id: 'e1', nome: 'Nível 1', icone: '2️⃣', cor: 'verde', descricao: '2 barras', xilofone: [0, 7], gerar: encontra([0, 7]) },
      { id: 'e2', nome: 'Nível 2', icone: '3️⃣', cor: 'verde', descricao: '3 barras', xilofone: [0, 4, 9], gerar: encontra([0, 4, 9]) },
      { id: 'e3', nome: 'Nível 3', icone: '4️⃣', cor: 'azul', descricao: '4 barras', xilofone: [0, 2, 4, 7], gerar: encontra([0, 2, 4, 7]) },
      { id: 'e4', nome: 'Nível 4', icone: '5️⃣', cor: 'laranja', descricao: '5 barras, com ajuda do Dó', xilofone: [0, 1, 2, 4, 5], gerar: encontraComReferencia([0, 1, 2, 4, 5]) },
      { id: 'e5', nome: 'Nível 5', icone: '8️⃣', cor: 'roxo', descricao: '8 barras, com ajuda do Dó', xilofone: [0, 1, 2, 3, 4, 5, 6, 7], gerar: encontraComReferencia([0, 1, 2, 3, 4, 5, 6, 7]) },
      { id: 'e6', nome: 'Nível 6', icone: '👑', cor: 'rosa', descricao: '8 barras, sem ajuda', xilofone: [0, 1, 2, 3, 4, 5, 6, 7], gerar: encontra([0, 1, 2, 3, 4, 5, 6, 7]) }
    ]
  };

  // ===== Igual ou diferente =====
  const OP_ID = [{ id: 'igual', icone: '🟰', nome: 'Iguais' }, { id: 'diferente', icone: '🔀', nome: 'Diferentes' }];
  const ESCALA = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79];
  function igualDiferente(n, mudanca, passo) {
    return () => {
      let i = ale(2, 6);
      const a = [];
      for (let k = 0; k < n; k++) { a.push(ESCALA[i]); i = Math.min(ESCALA.length - 1, Math.max(0, i + ale(-2, 2))); }
      const b = a.slice();
      const r = Math.random() < 0.5 ? 'igual' : 'diferente';
      if (r === 'diferente') {
        const k = ale(1, n - 1);
        const desvio = ale(mudanca[0], mudanca[1]) * (Math.random() < 0.5 ? -1 : 1);
        b[k] = a[k] + desvio;
      }
      const pausa = n * passo + 0.9;
      return {
        pergunta: 'As duas músicas são iguais?',
        sons: seguidas(a, passo, 'xilofone').concat(seguidas(b, passo, 'xilofone').map(s => Object.assign(s, { t: s.t + pausa }))),
        resposta: r, opcoes: OP_ID
      };
    };
  }
  const IGUAL = {
    id: 'igual-diferente', texto: 'Iguais ou diferentes? Escolhe o nível:',
    niveis: [
      { id: 'i1', nome: 'Nível 1', icone: '🐣', cor: 'verde', descricao: '3 notas', gerar: igualDiferente(3, [7, 12], 0.45) },
      { id: 'i2', nome: 'Nível 2', icone: '🐥', cor: 'azul', descricao: '4 notas', gerar: igualDiferente(4, [4, 7], 0.42) },
      { id: 'i3', nome: 'Nível 3', icone: '🦉', cor: 'laranja', descricao: '5 notas', gerar: igualDiferente(5, [2, 4], 0.38) },
      { id: 'i4', nome: 'Nível 4', icone: '🦅', cor: 'roxo', descricao: '6 notas, diferenças pequenas', gerar: igualDiferente(6, [1, 2], 0.34) }
    ]
  };

  // ===== Conta as notas =====
  function conta(min, max, passo, repetidas) {
    return () => {
      const n = ale(min, max);
      const base = ale(64, 76);
      const notas = [];
      for (let i = 0; i < n; i++) notas.push(repetidas ? base : base + ale(-5, 5));
      const opcoes = [];
      for (let k = min; k <= max; k++) opcoes.push({ id: k, icone: NUMEROS[k - 1] });
      return { pergunta: 'Quantas notas ouviste?', sons: seguidas(notas, passo, 'xilofone'), resposta: n, opcoes };
    };
  }
  const CONTA = {
    id: 'conta-notas', texto: 'Conta as notas! Escolhe o nível:',
    niveis: [
      { id: 'c1', nome: 'Nível 1', icone: '🐢', cor: 'verde', descricao: '1 a 3 notas, devagar', gerar: conta(1, 3, 0.7) },
      { id: 'c2', nome: 'Nível 2', icone: '🐇', cor: 'azul', descricao: '2 a 5 notas', gerar: conta(2, 5, 0.5) },
      { id: 'c3', nome: 'Nível 3', icone: '🐎', cor: 'laranja', descricao: '3 a 6 notas, mais depressa', gerar: conta(3, 6, 0.36) },
      { id: 'c4', nome: 'Nível 4', icone: '🔁', cor: 'roxo', descricao: 'Sempre a mesma nota', gerar: conta(3, 7, 0.32, true) }
    ]
  };

  // ===== Que instrumento é? =====
  const INSTRUMENTOS = [
    { id: 'xilofone', icone: '🥢', nome: 'Xilofone' },
    { id: 'tambor', icone: '🥁', nome: 'Tambor' },
    { id: 'piano', icone: '🎹', nome: 'Piano' },
    { id: 'flauta', icone: '🪈', nome: 'Flauta' },
    { id: 'robo', icone: '🤖', nome: 'Robô' },
    { id: 'sino', icone: '🔔', nome: 'Sino' },
    { id: 'guitarra', icone: '🎸', nome: 'Guitarra' }
  ];
  const instr = ids => ids.map(id => INSTRUMENTOS.find(i => i.id === id));
  function melodiaInstr(m, instrumento) {
    if (instrumento === 'tambor') return seguidas([m - 24, m - 24, m - 19], 0.35, 'tambor');
    return seguidas([m, m + 4, m + 7], 0.4, instrumento);
  }
  function queInstrumento(lista) {
    return () => {
      const i = escolhe(lista);
      return { pergunta: 'Que instrumento está a tocar?', sons: melodiaInstr(ale(67, 74), i.id), resposta: i.id, opcoes: lista };
    };
  }
  const NIVEIS_INSTR = [
    { id: 'q1', nome: 'Nível 1', icone: '🥁', cor: 'verde', descricao: '2 instrumentos', lista: instr(['xilofone', 'tambor']) },
    { id: 'q2', nome: 'Nível 2', icone: '🎹', cor: 'azul', descricao: '3 instrumentos', lista: instr(['tambor', 'piano', 'robo']) },
    { id: 'q3', nome: 'Nível 3', icone: '🪈', cor: 'laranja', descricao: '4 instrumentos', lista: instr(['piano', 'flauta', 'robo', 'sino']) },
    { id: 'q4', nome: 'Nível 4', icone: '🎸', cor: 'roxo', descricao: '5 instrumentos parecidos', lista: instr(['xilofone', 'piano', 'sino', 'guitarra', 'flauta']) },
    { id: 'q5', nome: 'Nível 5', icone: '👑', cor: 'rosa', descricao: 'Todos os 7 instrumentos', lista: INSTRUMENTOS }
  ].map(n => Object.assign(n, { gerar: queInstrumento(n.lista) }));
  const INSTR = {
    id: 'que-instrumento', texto: 'Que instrumento é? Escolhe o nível:',
    niveis: NIVEIS_INSTR,
    // fila para conhecer os sons antes de responder (não conta como resposta)
    extra(nivel) {
      return el('div', { class: 'mus-conhecer' }, [el('span', { text: 'Conhecer: ' })].concat(nivel.lista.map(i => el('button', {
        class: 'mus-timbre', 'aria-label': 'Ouvir ' + i.nome,
        onclick: () => melodiaInstr(72, i.id).forEach(s => M.tocarNota(s.m, s.instr, s.t))
      }, [el('span', { 'aria-hidden': 'true', text: i.icone }), el('span', { text: i.nome })]))));
    }
  };

  // ===== Forte ou suave, rápido ou lento =====
  const OP_FS = [{ id: 'suave', icone: '🐭', nome: 'Suave' }, { id: 'forte', icone: '🦁', nome: 'Forte' }];
  const OP_CRESC = [{ id: 'suave', icone: '🤫', nome: 'Fica mais suave' }, { id: 'forte', icone: '📢', nome: 'Fica mais forte' }];
  const OP_RL = [{ id: 'lento', icone: '🐢', nome: 'Lento' }, { id: 'rapido', icone: '🐇', nome: 'Rápido' }];
  const OP_ACEL = [{ id: 'lento', icone: '🐌', nome: 'Abranda' }, { id: 'rapido', icone: '🏎️', nome: 'Acelera' }];
  const frase = base => [0, 2, 4, 5, 7, 5, 4, 2].map(d => base + d);
  function forteSuave(fraco) {
    return () => {
      const r = Math.random() < 0.5 ? 'forte' : 'suave';
      return { pergunta: 'A música é forte ou suave?', sons: seguidas(frase(ale(64, 70)).slice(0, 5), 0.32, 'piano', r === 'forte' ? 1 : fraco), resposta: r, opcoes: OP_FS };
    };
  }
  function crescendo() {
    return () => {
      const r = Math.random() < 0.5 ? 'forte' : 'suave';
      const sons = seguidas(frase(ale(64, 70)), 0.3, 'piano').map((s, i) => {
        const k = i / 7;
        s.vol = r === 'forte' ? 0.08 + k * 0.92 : 1 - k * 0.92;
        return s;
      });
      return { pergunta: 'Fica mais forte ou mais suave?', sons, resposta: r, opcoes: OP_CRESC };
    };
  }
  function rapidoLento(rapido, lento) {
    return () => {
      const r = Math.random() < 0.5 ? 'rapido' : 'lento';
      const n = r === 'rapido' ? 8 : 5;
      return { pergunta: 'A música é rápida ou lenta?', sons: seguidas(frase(ale(64, 70)).slice(0, n), r === 'rapido' ? rapido : lento, 'xilofone'), resposta: r, opcoes: OP_RL };
    };
  }
  function acelera() {
    return () => {
      const r = Math.random() < 0.5 ? 'rapido' : 'lento';
      let t = 0;
      const sons = frase(ale(64, 70)).concat(frase(ale(64, 70)).reverse()).slice(0, 10).map((m, i) => {
        const s = { m, t, instr: 'xilofone' };
        const k = i / 9;
        t += r === 'rapido' ? 0.65 - k * 0.5 : 0.15 + k * 0.5;
        return s;
      });
      return { pergunta: 'A música acelera ou abranda?', sons, resposta: r, opcoes: OP_ACEL };
    };
  }
  const FORTE = {
    id: 'forte-rapido', texto: 'Forte ou suave? Rápido ou lento?',
    niveis: [
      { id: 'f1', nome: 'Forte ou suave', icone: '🦁', cor: 'verde', descricao: 'Muito forte ou muito suave', gerar: forteSuave(0.1) },
      { id: 'r1', nome: 'Rápido ou lento', icone: '🐇', cor: 'verde', descricao: 'Muito rápido ou muito lento', gerar: rapidoLento(0.14, 0.75) },
      { id: 'f2', nome: 'Forte ou suave 2', icone: '🐯', cor: 'azul', descricao: 'Menos diferença', gerar: forteSuave(0.3) },
      { id: 'r2', nome: 'Rápido ou lento 2', icone: '🐎', cor: 'azul', descricao: 'Menos diferença', gerar: rapidoLento(0.24, 0.48) },
      { id: 'f3', nome: 'Cresce ou diminui', icone: '📢', cor: 'roxo', descricao: 'Fica mais forte ou mais suave?', gerar: crescendo() },
      { id: 'r3', nome: 'Acelera ou abranda', icone: '🏎️', cor: 'roxo', descricao: 'Fica mais rápida ou mais lenta?', gerar: acelera() }
    ]
  };

  const JOGOS = [
    [AGUDO, 'Agudo ou grave', '👂', 'rosa', '7 níveis para treinar o ouvido'],
    [SOBE, 'Sobe ou desce', '🚀', 'azul', '9 níveis, do salto grande ao meio tom'],
    [ENCONTRA, 'Encontra a nota', '🎯', 'laranja', 'Ouve e toca a barra certa'],
    [IGUAL, 'Igual ou diferente', '🟰', 'verde', 'Compara duas músicas'],
    [CONTA, 'Conta as notas', '🔢', 'roxo', 'Quantas notas ouviste?'],
    [INSTR, 'Que instrumento é?', '🎸', 'rosa', 'Do tambor à guitarra'],
    [FORTE, 'Forte e rápido', '🦁', 'laranja', 'Forte, suave, rápido, lento']
  ];
  JOGOS.forEach(([jogo, nome, icone, cor, descricao]) => App.registarJogo({
    id: jogo.id === 'agudo' ? 'ouvido' : jogo.id, categoria: 'musica', nome, icone, cor, descricao, iniciar: jogoOuvido(jogo)
  }));
})();

/* Música: motor de som dos instrumentos + jogos Xilofone e Piano (tocar à vontade, gravar e ouvir).
 *
 * Todos os sons são gerados no momento com Web Audio (sem ficheiros: sem direitos de autor e funciona offline).
 * window.MusicaInstr é usado também pelos outros jogos de música (musica-jogos.js).
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;

  const NOMES = ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Lá♯', 'Si'];
  const nomeNota = midi => NOMES[midi % 12];
  const freq = midi => 440 * Math.pow(2, (midi - 69) / 12);

  // Barras do xilofone: Dó5 até Mi6 (10 barras, cores do arco-íris)
  const BARRAS = [
    { midi: 72, cor: '#ff4d4d' }, { midi: 74, cor: '#ff8c1a' }, { midi: 76, cor: '#ffd23f' },
    { midi: 77, cor: '#7ed957' }, { midi: 79, cor: '#2ec4a0' }, { midi: 81, cor: '#38b6ff' },
    { midi: 83, cor: '#4f7cff' }, { midi: 84, cor: '#9b5de5' }, { midi: 86, cor: '#e45dc8' },
    { midi: 88, cor: '#ff5d8f' }
  ];

  // ===== Motor de som =====
  let ctx = null, mestre = null;
  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 4;
      mestre = ctx.createGain();
      mestre.gain.value = 0.8;
      mestre.connect(comp).connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => null);
    return ctx;
  }
  const somLigado = () => localStorage.getItem('som') !== 'off';

  let avisouSom = false;
  function avisarSemSom() {
    if (avisouSom) return;
    avisouSom = true;
    App.mostrarAviso('O som está desligado. Toca em 🔇 lá em cima!');
  }

  function parcial(a, destino, f, t, vol, decai, tipo, ataque) {
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = tipo || 'sine';
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (ataque || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + decai);
    o.connect(g).connect(destino);
    o.start(t);
    o.stop(t + decai + 0.05);
    return o;
  }

  // instrumento: 'xilofone' | 'piano' | 'robo' | 'flauta' | 'sino' | 'guitarra' | 'tambor'
  function tocarNota(midi, instrumento, quando, volume) {
    if (!somLigado()) { avisarSemSom(); return; }
    const a = audio();
    if (!a) return;
    const t = a.currentTime + (quando || 0);
    const f = freq(midi);
    const v = volume || 1;
    try {
      if (instrumento === 'piano') {
        const filtro = a.createBiquadFilter();
        filtro.type = 'lowpass';
        filtro.frequency.setValueAtTime(Math.min(9000, f * 8), t);
        filtro.frequency.exponentialRampToValueAtTime(Math.max(400, f * 2), t + 1.2);
        filtro.connect(mestre);
        parcial(a, filtro, f, t, 0.32 * v, 2.2, 'triangle', 0.005);
        parcial(a, filtro, f * 2.003, t, 0.12 * v, 1.3, 'sine', 0.005);
        parcial(a, filtro, f * 3.01, t, 0.05 * v, 0.7, 'sine', 0.005);
        parcial(a, filtro, f * 0.998, t, 0.12 * v, 2.0, 'sine', 0.005);
      } else if (instrumento === 'robo') {
        const filtro = a.createBiquadFilter();
        filtro.type = 'lowpass';
        filtro.frequency.value = 2200;
        filtro.connect(mestre);
        const o = parcial(a, filtro, f, t, 0.13 * v, 0.6, 'square', 0.01);
        o.frequency.setValueAtTime(f * 1.5, t);
        o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
      } else if (instrumento === 'flauta') {
        const o = parcial(a, mestre, f, t, 0.3 * v, 1.0, 'sine', 0.06);
        const lfo = a.createOscillator();
        const lg = a.createGain();
        lfo.frequency.value = 5.5;
        lg.gain.value = f * 0.012;
        lfo.connect(lg).connect(o.frequency);
        lfo.start(t + 0.15);
        lfo.stop(t + 1.05);
        parcial(a, mestre, f * 2, t, 0.04 * v, 0.8, 'sine', 0.06);
      } else if (instrumento === 'sino') {
        parcial(a, mestre, f, t, 0.28 * v, 2.6, 'sine', 0.002);
        parcial(a, mestre, f * 2.76, t, 0.12 * v, 1.4, 'sine', 0.002);
        parcial(a, mestre, f * 5.4, t, 0.06 * v, 0.7, 'sine', 0.002);
        parcial(a, mestre, f * 8.93, t, 0.03 * v, 0.35, 'sine', 0.001);
      } else if (instrumento === 'guitarra') {
        const filtro = a.createBiquadFilter();
        filtro.type = 'lowpass';
        filtro.frequency.setValueAtTime(f * 6, t);
        filtro.frequency.exponentialRampToValueAtTime(f * 1.2, t + 0.6);
        filtro.connect(mestre);
        parcial(a, filtro, f, t, 0.3 * v, 1.4, 'sawtooth', 0.003);
        parcial(a, filtro, f * 1.003, t, 0.12 * v, 1.2, 'triangle', 0.003);
      } else if (instrumento === 'tambor') {
        const o = parcial(a, mestre, f, t, 0.6 * v, 0.45, 'sine', 0.002);
        o.frequency.setValueAtTime(f * 2.2, t);
        o.frequency.exponentialRampToValueAtTime(f * 0.9, t + 0.12);
        const n = a.createBufferSource();
        const buf = a.createBuffer(1, Math.floor(a.sampleRate * 0.12), a.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
        n.buffer = buf;
        const ng = a.createGain();
        ng.gain.value = 0.18 * v;
        n.connect(ng).connect(mestre);
        n.start(t);
      } else { // xilofone
        parcial(a, mestre, f, t, 0.45 * v, 1.3, 'sine', 0.002);
        parcial(a, mestre, f * 3.98, t, 0.12 * v, 0.22, 'sine', 0.002);
        parcial(a, mestre, f * 9.2, t, 0.05 * v, 0.06, 'sine', 0.001);
      }
    } catch (e) { /* sem som, sem problema */ }
  }

  // ===== Toques: vários dedos ao mesmo tempo e deslizar o dedo pelas teclas =====
  // contentor: elemento com filhos [data-nota]; aoTocar(elementoTecla)
  function ligarToques(contentor, aoTocar) {
    const ativos = new Map();
    const teclaEm = (x, y) => {
      const n = document.elementFromPoint(x, y);
      const t = n && n.closest('[data-nota]');
      return t && contentor.contains(t) ? t : null;
    };
    contentor.addEventListener('pointerdown', e => {
      const t = e.target.closest('[data-nota]');
      if (!t) return;
      e.preventDefault();
      ativos.set(e.pointerId, t);
      aoTocar(t);
    });
    contentor.addEventListener('pointermove', e => {
      if (!ativos.has(e.pointerId)) return;
      const t = teclaEm(e.clientX, e.clientY);
      if (t && t !== ativos.get(e.pointerId)) { ativos.set(e.pointerId, t); aoTocar(t); }
    });
    const fim = e => ativos.delete(e.pointerId);
    contentor.addEventListener('pointerup', fim);
    contentor.addEventListener('pointercancel', fim);
    contentor.addEventListener('lostpointercapture', fim);
    contentor.addEventListener('contextmenu', e => e.preventDefault());
  }

  function acender(tecla, classe, ms) {
    classe = classe || 'toca';
    tecla.classList.remove(classe);
    void tecla.offsetWidth;
    tecla.classList.add(classe);
    clearTimeout(tecla._apagar);
    tecla._apagar = setTimeout(() => tecla.classList.remove(classe), ms || 260);
  }

  // ===== Xilofone (usado em vários jogos) =====
  // opcoes: { barras: [indices em BARRAS], nomes: bool, aoTocar(midi, tecla) }
  function criarXilofone(opcoes) {
    const lista = (opcoes.barras || BARRAS.map((_, i) => i)).map(i => BARRAS[i]);
    const xilo = el('div', { class: 'xilo', role: 'group', 'aria-label': 'Xilofone' });
    xilo.appendChild(el('span', { class: 'xilo-trilho cima', 'aria-hidden': 'true' }));
    xilo.appendChild(el('span', { class: 'xilo-trilho baixo', 'aria-hidden': 'true' }));
    const teclas = lista.map((b, i) => {
      const alt = 100 - (i * 40) / Math.max(1, lista.length - 1);
      const t = el('button', {
        class: 'xilo-barra',
        'data-nota': String(b.midi),
        'aria-label': nomeNota(b.midi),
        style: '--cor:' + b.cor + ';--alt:' + alt + '%'
      }, [
        el('span', { class: 'xilo-prego', 'aria-hidden': 'true' }),
        opcoes.nomes === false ? null : el('span', { class: 'xilo-nome', text: nomeNota(b.midi) }),
        el('span', { class: 'xilo-prego', 'aria-hidden': 'true' })
      ]);
      xilo.appendChild(t);
      return t;
    });
    ligarToques(xilo, t => {
      const midi = Number(t.dataset.nota);
      tocarNota(midi, 'xilofone');
      acender(t);
      if (opcoes.aoTocar) opcoes.aoTocar(midi, t);
    });
    return {
      el: xilo,
      teclas,
      tecla: midi => teclas.find(t => Number(t.dataset.nota) === midi),
      // toca uma nota "sozinho" (demonstração), acendendo a barra
      demo(midi, quando) {
        tocarNota(midi, 'xilofone', quando || 0);
        const t = this.tecla(midi);
        if (t) setTimeout(() => acender(t, 'toca', 320), (quando || 0) * 1000);
      }
    };
  }

  // Teclado do computador: A S D F G H J K L Ç (ou 1 a 0) tocam as teclas por ordem
  const MAPA_TECLAS = ['asdfghjklç;', '1234567890'];
  function ligarTecladoFisico(teclas, aoTocar) {
    const f = e => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target && /input|textarea/i.test(e.target.tagName)) return;
      const k = e.key.toLowerCase();
      for (const linha of MAPA_TECLAS) {
        const i = linha.indexOf(k);
        if (i >= 0 && teclas[i]) { e.preventDefault(); aoTocar(teclas[i]); return; }
      }
    };
    document.addEventListener('keydown', f);
    return () => document.removeEventListener('keydown', f);
  }

  // ===== Gravar e ouvir =====
  function criarGravador(tocar) {
    let gravando = false, inicio = 0, notas = [], timers = [];
    const btnGravar = el('button', { class: 'mus-btn cor-rosa', text: '🔴 Gravar' });
    const btnOuvir = el('button', { class: 'mus-btn cor-verde', text: '▶️ Ouvir', disabled: '' });
    function pararOuvir() { timers.forEach(clearTimeout); timers = []; btnOuvir.textContent = '▶️ Ouvir'; }
    btnGravar.addEventListener('click', () => {
      pararOuvir();
      if (!gravando) {
        gravando = true; notas = []; inicio = 0;
        btnGravar.textContent = '⏹️ Parar';
        btnGravar.classList.add('a-gravar');
        btnOuvir.disabled = true;
      } else {
        gravando = false;
        btnGravar.textContent = '🔴 Gravar';
        btnGravar.classList.remove('a-gravar');
        btnOuvir.disabled = notas.length === 0;
      }
    });
    btnOuvir.addEventListener('click', () => {
      if (timers.length) return pararOuvir();
      if (!notas.length) return;
      btnOuvir.textContent = '⏹️ Parar';
      notas.forEach(n => timers.push(setTimeout(() => tocar(n.chave), n.t)));
      timers.push(setTimeout(pararOuvir, notas[notas.length - 1].t + 900));
    });
    return {
      el: el('div', { class: 'mus-gravador' }, [btnGravar, btnOuvir]),
      registar(chave) {
        if (!gravando || timers.length) return;
        const agora = performance.now();
        if (!notas.length) inicio = agora;
        if (notas.length < 400) notas.push({ chave, t: agora - inicio });
      },
      limpar: pararOuvir
    };
  }

  window.MusicaInstr = { BARRAS, nomeNota, freq, tocarNota, ligarToques, acender, criarXilofone, ligarTecladoFisico, audio };

  // ===== Jogo: Xilofone =====
  function iniciarXilofone(ecra) {
    if (window.Musica) Musica.pausar(true);
    let reproduzir = false;
    const xilo = criarXilofone({
      aoTocar: midi => { if (!reproduzir) grav.registar(midi); }
    });
    const grav = criarGravador(midi => { reproduzir = true; xilo.demo(midi); reproduzir = false; });
    const btnNomes = el('button', { class: 'mus-btn cor-azul', text: '🔤 Nomes' });
    btnNomes.addEventListener('click', () => xilo.el.classList.toggle('sem-nomes'));
    grav.el.appendChild(btnNomes);
    ecra.appendChild(el('div', { class: 'mus-livre' }, [
      el('p', { class: 'subtitulo', text: 'Toca nas barras! Podes deslizar o dedo. 🥢' }),
      xilo.el,
      grav.el
    ]));
    const desligarTeclado = ligarTecladoFisico(xilo.teclas, t => {
      const midi = Number(t.dataset.nota);
      tocarNota(midi, 'xilofone'); acender(t); grav.registar(midi);
    });
    return () => { grav.limpar(); desligarTeclado(); if (window.Musica) Musica.pausar(false); };
  }

  // ===== Jogo: Piano =====
  const TIMBRES = [
    { id: 'piano', nome: 'Piano', icone: '🎹' },
    { id: 'flauta', nome: 'Flauta', icone: '🪈' },
    { id: 'robo', nome: 'Robô', icone: '🤖' }
  ];
  const BRANCAS = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76]; // Dó4 até Mi5
  const PRETAS = [61, 63, 66, 68, 70, 73, 75];

  function iniciarPiano(ecra) {
    if (window.Musica) Musica.pausar(true);
    let timbre = localStorage.getItem('musica:timbre') || 'piano';
    if (!TIMBRES.some(t => t.id === timbre)) timbre = 'piano';
    let reproduzir = false;

    const piano = el('div', { class: 'piano', role: 'group', 'aria-label': 'Piano' });
    const brancas = BRANCAS.map((m, i) => el('button', {
      class: 'piano-branca', 'data-nota': String(m), 'aria-label': nomeNota(m),
      style: '--cor:' + BARRAS[i].cor
    }, [el('span', { class: 'piano-nome', text: nomeNota(m) })]));
    brancas.forEach(b => piano.appendChild(b));
    PRETAS.forEach(m => {
      const antes = BRANCAS.indexOf(m - 1) + 1; // fica na fronteira entre duas brancas
      piano.appendChild(el('button', {
        class: 'piano-preta', 'data-nota': String(m), 'aria-label': nomeNota(m),
        style: '--pos:' + antes
      }));
    });

    function tocar(t) {
      const midi = Number(t.dataset.nota);
      tocarNota(midi, timbre);
      acender(t);
      if (!reproduzir) grav.registar(midi);
    }
    ligarToques(piano, tocar);
    const grav = criarGravador(midi => {
      const t = piano.querySelector('[data-nota="' + midi + '"]');
      reproduzir = true; if (t) tocar(t); reproduzir = false;
    });

    const escolha = el('div', { class: 'mus-timbres', role: 'group', 'aria-label': 'Som do piano' });
    TIMBRES.forEach(tb => {
      const b = el('button', {
        class: 'mus-timbre' + (tb.id === timbre ? ' ativo' : ''),
        'aria-pressed': String(tb.id === timbre)
      }, [el('span', { 'aria-hidden': 'true', text: tb.icone }), el('span', { text: tb.nome })]);
      b.addEventListener('click', () => {
        timbre = tb.id;
        localStorage.setItem('musica:timbre', timbre);
        escolha.querySelectorAll('.mus-timbre').forEach(x => {
          x.classList.toggle('ativo', x === b);
          x.setAttribute('aria-pressed', String(x === b));
        });
        tocarNota(72, timbre);
      });
      escolha.appendChild(b);
    });

    ecra.appendChild(el('div', { class: 'mus-livre' }, [escolha, piano, grav.el]));
    const desligarTeclado = ligarTecladoFisico(brancas, tocar);
    return () => { grav.limpar(); desligarTeclado(); if (window.Musica) Musica.pausar(false); };
  }

  App.registarJogo({
    id: 'xilofone', categoria: 'musica', nome: 'Xilofone', icone: '🥢', cor: 'laranja',
    descricao: 'Toca, grava e ouve', iniciar: iniciarXilofone
  });
  App.registarJogo({
    id: 'piano', categoria: 'musica', nome: 'Piano', icone: '🎹', cor: 'azul',
    descricao: 'Piano, flauta e robô', iniciar: iniciarPiano
  });
})();

/* Música ambiente calma, composta no momento pelo próprio dispositivo (Web Audio).
 * Não usa ficheiros de som: não há direitos de autor de terceiros e funciona sem internet.
 * Estilo "caixinha de música": acordes suaves (Dó - Lá menor - Fá - Sol), um baixo leve
 * e uma melodia pentatónica que vai variando sozinha, a cerca de 66 batidas por minuto.
 *
 * Regras:
 *  - Só toca se o som geral estiver ligado ('som' != 'off') e a música também ('musica' != 'off').
 *  - Os browsers (sobretudo no iPhone/iPad) só deixam tocar depois de um toque: começa no primeiro toque.
 *  - Fica baixinha e baixa ainda mais quando há sons dos jogos ou voz (Musica.baixar()).
 *  - Pára quando a app fica em segundo plano.
 */
(function () {
  'use strict';

  const VOLUME = 0.45;        // volume da música (antes do mestre geral, muito baixo)
  const BPM = 66;
  const BATIDA = 60 / BPM;
  const ACORDES = [           // notas MIDI: Dó, Lá menor, Fá, Sol
    [48, 55, 60, 64],
    [45, 52, 57, 60],
    [41, 48, 53, 57],
    [43, 50, 55, 59]
  ];
  const ESCALA = [60, 62, 64, 67, 69, 72, 74, 76, 79]; // Dó pentatónico (nunca soa "errado")

  let ctx = null, mestre = null, saida = null, reverb = null;
  let relogio = null, proximoCompasso = 0, compasso = 0, ultimaNota = 4;
  let aTocar = false;

  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const querMusica = () => localStorage.getItem('som') !== 'off' && localStorage.getItem('musica') !== 'off';

  // Eco suave (reverberação) feito com ruído que se vai apagando
  function criarReverb(a) {
    const dur = 2.8, n = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(2, n, a.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    }
    const conv = a.createConvolver();
    conv.buffer = buf;
    return conv;
  }

  function preparar() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    mestre = ctx.createGain();
    mestre.gain.value = 0;
    mestre.connect(ctx.destination);
    // Filtro para tirar os agudos: som mais macio
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.value = 2600;
    filtro.connect(mestre);
    reverb = criarReverb(ctx);
    const molhado = ctx.createGain();
    molhado.gain.value = 0.35;
    reverb.connect(molhado).connect(filtro);
    saida = ctx.createGain();
    saida.connect(filtro);
    saida.connect(reverb);
    return ctx;
  }

  // Nota de caixinha de música: fundamental + harmónicos que se apagam depressa
  function notaCaixinha(m, t, vol) {
    const f = hz(m);
    [[1, 1], [2, 0.25], [4, 0.06]].forEach(([mult, v]) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f * mult;
      const dur = mult === 1 ? 2.2 : 0.8;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * v, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(saida);
      o.start(t);
      o.stop(t + dur + 0.05);
    });
  }

  // Acorde de fundo: entra e sai devagar
  function acordeFundo(notas, t, dur) {
    notas.slice(1).forEach(m => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = hz(m);
      o.detune.value = (Math.random() - 0.5) * 8;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.035, t + dur * 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.6);
      o.connect(g).connect(saida);
      o.start(t);
      o.stop(t + dur + 0.7);
    });
    // Baixo
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = hz(notas[0] - 12);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(saida);
    o.start(t);
    o.stop(t + dur + 0.1);
  }

  // Melodia: anda aos passinhos pela escala, prefere notas do acorde, com pausas para respirar
  function melodia(acorde, t) {
    const notasAcorde = acorde.map(m => m % 12);
    const frase = compasso % 8;
    if (frase === 7) { // fim de frase: nota longa e descanso
      const alvo = ESCALA.findIndex(m => m % 12 === notasAcorde[2]);
      ultimaNota = alvo >= 0 ? alvo : ultimaNota;
      notaCaixinha(ESCALA[ultimaNota], t, 0.16);
      return;
    }
    for (let b = 0; b < 4; b++) {
      for (let meio = 0; meio < 2; meio++) {
        const chance = meio === 0 ? (b === 0 ? 0.9 : 0.55) : 0.18;
        if (Math.random() > chance) continue;
        let i = ultimaNota + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)];
        i = Math.max(0, Math.min(ESCALA.length - 1, i));
        if (b === 0 && !notasAcorde.includes(ESCALA[i] % 12)) {
          const perto = [i - 1, i + 1].find(k => ESCALA[k] && notasAcorde.includes(ESCALA[k] % 12));
          if (perto !== undefined) i = perto;
        }
        ultimaNota = i;
        notaCaixinha(ESCALA[i], t + (b + meio / 2) * BATIDA, b === 0 ? 0.15 : 0.11);
      }
    }
  }

  function agendar() {
    while (proximoCompasso < ctx.currentTime + 1.5) {
      const acorde = ACORDES[compasso % ACORDES.length];
      const dur = BATIDA * 4;
      acordeFundo(acorde, proximoCompasso, dur);
      // A cada 16 compassos, 2 compassos só com acordes (descanso)
      if (compasso % 16 < 14) melodia(acorde, proximoCompasso);
      proximoCompasso += dur;
      compasso++;
    }
  }

  function volumeMestre(v, tempo) {
    if (!ctx) return;
    const t = ctx.currentTime;
    mestre.gain.cancelScheduledValues(t);
    mestre.gain.setValueAtTime(mestre.gain.value, t);
    mestre.gain.linearRampToValueAtTime(v, t + (tempo || 1.5));
  }

  function tocar() {
    if (!querMusica() || document.hidden) return;
    if (!preparar()) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => null);
    if (aTocar) return;
    aTocar = true;
    proximoCompasso = ctx.currentTime + 0.2;
    compasso = 0;
    agendar();
    relogio = setInterval(agendar, 300);
    volumeMestre(VOLUME, 3);
  }

  function parar() {
    if (!aTocar) return;
    aTocar = false;
    clearInterval(relogio);
    volumeMestre(0, 0.6);
    setTimeout(() => { if (!aTocar && ctx) ctx.suspend().catch(() => null); }, 800);
  }

  function atualizar() { querMusica() ? tocar() : parar(); }

  // Baixa a música por uns segundos (sons dos jogos, voz)
  let repor = null;
  function baixar(segundos) {
    if (!aTocar) return;
    volumeMestre(VOLUME * 0.35, 0.08);
    clearTimeout(repor);
    repor = setTimeout(() => { if (aTocar) volumeMestre(VOLUME, 1.2); }, (segundos || 1.2) * 1000);
  }

  // Começa no primeiro toque (os browsers não deixam tocar som sem um toque)
  function aoTocar() {
    if (!querMusica()) return;
    tocar();
    if (ctx && ctx.state === 'running') {
      ['pointerdown', 'touchend', 'click', 'keydown'].forEach(e => document.removeEventListener(e, aoTocar, true));
    }
  }
  function esperarToque() {
    ['pointerdown', 'touchend', 'click', 'keydown'].forEach(e => document.addEventListener(e, aoTocar, true));
  }
  esperarToque();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) parar();
    else if (querMusica()) { tocar(); esperarToque(); }
  });
  window.addEventListener('som-mudou', () => { atualizar(); if (querMusica()) esperarToque(); });

  window.Musica = { tocar, parar, atualizar, baixar, ligada: querMusica };
})();

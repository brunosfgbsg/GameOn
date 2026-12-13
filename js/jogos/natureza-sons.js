/* Ciência e natureza: sons dos animais.
 * Os sons são gravações reais de animais, livres de direitos (CC0), em sons/animais/<id>.mp3
 * (origem de cada uma em sons/animais/CREDITOS.txt). Ficam guardadas para funcionar sem internet.
 * Se uma gravação não carregar, toca-se a imitação gerada com Web Audio (abaixo).
 *
 * SonsAnimais.tocar(id)  toca o som do animal (respeita o som desligado e baixa a música).
 * SonsAnimais.gerar(id, ctx, destino, t0) agenda o som num contexto qualquer (usado em testes).
 */
(function () {
  'use strict';

  // ===== Peças básicas =====
  function curva(param, t0, pontos) {
    if (typeof pontos === 'number') { param.setValueAtTime(pontos, t0); return; }
    param.setValueAtTime(pontos[0][1], t0 + pontos[0][0]);
    for (let i = 1; i < pontos.length; i++) param.linearRampToValueAtTime(pontos[i][1], t0 + pontos[i][0]);
  }
  function fim(pontos) { return pontos[pontos.length - 1][0]; }

  const buffers = new WeakMap();
  function bufferRuido(a) {
    let b = buffers.get(a);
    if (!b) {
      const n = Math.floor(a.sampleRate * 2.5);
      b = a.createBuffer(1, n, a.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      buffers.set(a, b);
    }
    return b;
  }
  function curvaDistorcao(k) {
    const n = 1024, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
    return c;
  }

  /* Uma voz. o = {
   *   tipo: 'sawtooth' | 'square' | 'triangle' | 'sine' | null (só ruído),
   *   f0: [[t, Hz], ...]    altura da voz ao longo do tempo
   *   env: [[t, 0..1], ...]  volume ao longo do tempo (o último t é a duração)
   *   formantes: [{ f: Hz | [[t,Hz]...], q, g }]   ressonâncias da "boca"
   *   passaBaixo / passaAlto: { f: Hz | [[t,Hz]...], q }
   *   ruido: 0..1   sopro misturado na voz
   *   vibrato: [Hz, profundidade em Hz], tremor: [Hz, 0..1]
   *   pan: número ou [[t, -1..1]...], distorcer: força, vol
   * } */
  function voz(a, destino, t0, o) {
    const dur = fim(o.env);
    const parar = t0 + dur + 0.05;
    const fonte = a.createGain();
    const fontes = [];

    if (o.tipo) {
      const osc = a.createOscillator();
      osc.type = o.tipo;
      curva(osc.frequency, t0, o.f0);
      if (o.vibrato) {
        const lfo = a.createOscillator();
        const prof = a.createGain();
        lfo.frequency.value = o.vibrato[0];
        prof.gain.value = o.vibrato[1];
        lfo.connect(prof).connect(osc.frequency);
        fontes.push(lfo);
      }
      osc.connect(fonte);
      fontes.push(osc);
    }
    if (o.ruido) {
      const r = a.createBufferSource();
      r.buffer = bufferRuido(a);
      const g = a.createGain();
      g.gain.value = o.ruido;
      r.connect(g).connect(fonte);
      fontes.push(r);
    }

    let atual = fonte;
    if (o.distorcer) {
      const w = a.createWaveShaper();
      w.curve = curvaDistorcao(o.distorcer);
      atual.connect(w);
      atual = w;
    }
    [['lowpass', o.passaBaixo], ['highpass', o.passaAlto]].forEach(([tipo, p]) => {
      if (!p) return;
      const f = a.createBiquadFilter();
      f.type = tipo;
      curva(f.frequency, t0, p.f);
      f.Q.value = p.q || 0.7;
      atual.connect(f);
      atual = f;
    });

    const envolvente = a.createGain();
    envolvente.gain.value = 0;
    if (o.formantes && o.formantes.length) {
      o.formantes.forEach(fm => {
        const f = a.createBiquadFilter();
        f.type = 'bandpass';
        curva(f.frequency, t0, fm.f);
        f.Q.value = fm.q || 5;
        const g = a.createGain();
        g.gain.value = fm.g || 1;
        atual.connect(f).connect(g).connect(envolvente);
      });
    } else {
      atual.connect(envolvente);
    }
    const vol = o.vol == null ? 1 : o.vol;
    curva(envolvente.gain, t0, o.env.map(([t, v]) => [t, v * vol]));

    let saida = envolvente;
    if (o.tremor) {
      const am = a.createGain();
      am.gain.value = 1 - o.tremor[1];
      const lfo = a.createOscillator();
      const prof = a.createGain();
      lfo.frequency.value = o.tremor[0];
      prof.gain.value = o.tremor[1];
      lfo.connect(prof).connect(am.gain);
      fontes.push(lfo);
      saida.connect(am);
      saida = am;
    }
    if (o.pan != null && a.createStereoPanner) {
      const p = a.createStereoPanner();
      curva(p.pan, t0, o.pan);
      saida.connect(p);
      saida = p;
    }
    saida.connect(destino);
    fontes.forEach(s => { s.start(t0); s.stop(parar); });
    return dur;
  }

  function env(ataque, dur, sustem) {
    const s = sustem == null ? 0.75 : sustem;
    return [[0, 0], [ataque, 1], [dur * 0.7, s], [dur, 0]];
  }

  // Formantes de vogais (aproximados)
  const A = [{ f: 800, q: 5, g: 3 }, { f: 1250, q: 6, g: 2 }, { f: 2600, q: 8, g: 0.7 }];
  const O = [{ f: 500, q: 5, g: 3 }, { f: 950, q: 6, g: 2 }, { f: 2500, q: 8, g: 0.6 }];
  const U = [{ f: 330, q: 5, g: 3.4 }, { f: 800, q: 6, g: 1.6 }];
  const E = [{ f: 560, q: 6, g: 3 }, { f: 1900, q: 8, g: 1.6 }];
  const I = [{ f: 320, q: 6, g: 2.4 }, { f: 2300, q: 8, g: 2 }];

  // ===== Os sons =====
  const SONS = {
    vaca(a, d, t) {
      return voz(a, d, t, {
        tipo: 'sawtooth', f0: [[0, 92], [0.3, 120], [1.2, 112], [1.65, 82]],
        env: [[0, 0], [0.22, 1], [1.25, 0.85], [1.7, 0]],
        passaBaixo: { f: [[0, 260], [0.4, 950], [1.2, 700], [1.7, 260]], q: 4 },
        formantes: [{ f: [[0, 300], [0.5, 480]], q: 3, g: 3 }, { f: 850, q: 5, g: 1.4 }],
        vibrato: [4.5, 2], ruido: 0.06, vol: 1.1
      });
    },
    cao(a, d, t) {
      [[0, 1], [0.34, 0.92]].forEach(([dt, k]) => voz(a, d, t + dt, {
        tipo: 'sawtooth', f0: [[0, 360 * k], [0.04, 620 * k], [0.18, 380 * k]],
        env: [[0, 0], [0.012, 1], [0.08, 0.65], [0.2, 0]],
        formantes: [{ f: 750, q: 4, g: 3 }, { f: 1350, q: 5, g: 2.2 }, { f: 2700, q: 6, g: 0.8 }],
        ruido: 0.4, vol: 1.15
      }));
      return 0.6;
    },
    gato(a, d, t) {
      return voz(a, d, t, {
        tipo: 'sawtooth', f0: [[0, 470], [0.3, 760], [0.65, 670], [1.0, 430]],
        env: [[0, 0], [0.08, 0.9], [0.75, 0.8], [1.02, 0]],
        formantes: [
          { f: [[0, 340], [0.35, 950], [0.85, 430]], q: 6, g: 3 },
          { f: [[0, 2400], [0.35, 1500], [0.85, 850]], q: 8, g: 2 }
        ],
        vibrato: [6, 7], vol: 0.8
      });
    },
    ovelha(a, d, t) {
      return voz(a, d, t, {
        tipo: 'sawtooth', f0: [[0, 290], [0.15, 340], [0.95, 320], [1.15, 270]],
        env: [[0, 0], [0.08, 1], [0.9, 0.8], [1.15, 0]],
        formantes: E, vibrato: [8, 12], tremor: [8, 0.45], vol: 1.3
      });
    },
    pato(a, d, t) {
      [0, 0.22, 0.46].forEach((dt, i) => voz(a, d, t + dt, {
        tipo: 'square', f0: [[0, 310 - i * 10], [0.16, 230]],
        env: [[0, 0], [0.01, 1], [0.1, 0.7], [0.17, 0]],
        formantes: [{ f: 1150, q: 8, g: 3 }, { f: 2500, q: 9, g: 2 }, { f: 600, q: 4, g: 1 }],
        ruido: 0.15, vol: 0.9
      }));
      return 0.65;
    },
    galo(a, d, t) {
      const silabas = [[0, 0.12, 520, 560], [0.17, 0.12, 640, 690], [0.34, 0.15, 700, 760], [0.55, 0.75, 840, 560]];
      silabas.forEach(([dt, dur, f1, f2], i) => voz(a, d, t + dt, {
        tipo: 'sawtooth', f0: [[0, f1], [dur * 0.4, f2 + 40], [dur, f2]],
        env: [[0, 0], [0.02, 1], [dur * 0.75, 0.85], [dur, 0]],
        formantes: O, vibrato: i === 3 ? [7, 18] : null, ruido: 0.12, vol: 1
      }));
      return 1.3;
    },
    galinha(a, d, t) {
      [0, 0.15, 0.3].forEach(dt => voz(a, d, t + dt, {
        tipo: 'sawtooth', f0: [[0, 430], [0.09, 380]],
        env: [[0, 0], [0.01, 1], [0.05, 0.6], [0.1, 0]],
        formantes: O, ruido: 0.1, vol: 0.95
      }));
      voz(a, d, t + 0.5, {
        tipo: 'sawtooth', f0: [[0, 450], [0.15, 680], [0.45, 520]],
        env: [[0, 0], [0.02, 1], [0.35, 0.8], [0.45, 0]],
        formantes: O, vibrato: [9, 15], ruido: 0.1, vol: 0.95
      });
      return 1;
    },
    porco(a, d, t) {
      [0, 0.42].forEach(dt => voz(a, d, t + dt, {
        tipo: 'sawtooth', f0: [[0, 115], [0.1, 175], [0.3, 105]],
        env: [[0, 0], [0.03, 1], [0.2, 0.8], [0.3, 0]],
        formantes: [{ f: 380, q: 3, g: 3.5 }, { f: 950, q: 4, g: 1.8 }, { f: 2200, q: 6, g: 0.5 }],
        ruido: 0.45, tremor: [34, 0.6], vol: 1.3
      }));
      return 0.75;
    },
    cavalo(a, d, t) {
      voz(a, d, t, {
        tipo: 'sawtooth', f0: [[0, 950], [0.15, 1120], [0.9, 760], [1.4, 460]],
        env: [[0, 0], [0.05, 0.9], [1.0, 0.75], [1.4, 0]],
        formantes: [{ f: [[0, 1250], [1.4, 700]], q: 5, g: 2.5 }, { f: [[0, 2700], [1.4, 1400]], q: 7, g: 1.4 }],
        vibrato: [11, 95], ruido: 0.12, vol: 0.9
      });
      // bufar no fim: "brrr"
      voz(a, d, t + 1.45, {
        tipo: null, env: [[0, 0], [0.04, 1], [0.25, 0.5], [0.35, 0]],
        passaBaixo: { f: 700, q: 1 }, ruido: 1, tremor: [28, 0.8], vol: 1.4
      });
      return 1.8;
    },
    burro(a, d, t) {
      [0, 0.95].forEach(dt => {
        voz(a, d, t + dt, {
          tipo: 'square', f0: [[0, 760], [0.3, 860]],
          env: [[0, 0], [0.04, 0.8], [0.28, 0.8], [0.33, 0]],
          formantes: I, ruido: 0.25, vol: 0.8
        });
        voz(a, d, t + dt + 0.35, {
          tipo: 'sawtooth', f0: [[0, 280], [0.45, 190]],
          env: [[0, 0], [0.03, 1], [0.38, 0.8], [0.48, 0]],
          formantes: A, ruido: 0.25, tremor: [20, 0.3], vol: 1.1
        });
      });
      return 1.8;
    },
    passaro(a, d, t) {
      const tempos = [0, 0.12, 0.24, 0.55, 0.66, 0.78, 0.9];
      tempos.forEach((dt, i) => {
        const alto = i % 2 ? 4300 : 3900;
        voz(a, d, t + dt, {
          tipo: 'sine', f0: [[0, 2600], [0.03, alto], [0.07, 3100]],
          env: [[0, 0], [0.008, 1], [0.05, 0.6], [0.08, 0]], vol: 0.45
        });
      });
      return 1;
    },
    coruja(a, d, t) {
      [[0, 0.38], [0.62, 0.18], [0.86, 0.5]].forEach(([dt, dur]) => voz(a, d, t + dt, {
        tipo: 'sine', f0: [[0, 350], [0.07, 400], [dur, 330]],
        env: [[0, 0], [0.06, 1], [dur * 0.7, 0.8], [dur, 0]],
        passaBaixo: { f: 1100, q: 0.7 }, ruido: 0.04, vibrato: [5, 3], vol: 0.85
      }));
      return 1.4;
    },
    sapo(a, d, t) {
      [0, 0.32].forEach(dt => voz(a, d, t + dt, {
        tipo: 'sawtooth', f0: [[0, 190], [0.22, 150]],
        env: [[0, 0], [0.015, 1], [0.17, 0.85], [0.23, 0]],
        formantes: [{ f: 520, q: 4, g: 3 }, { f: 1450, q: 5, g: 1.8 }],
        tremor: [27, 0.95], vol: 1.3
      }));
      return 0.6;
    },
    leao(a, d, t) {
      return voz(a, d, t, {
        tipo: 'sawtooth', f0: [[0, 70], [0.45, 125], [1.25, 95], [1.9, 60]],
        env: [[0, 0], [0.45, 1], [1.3, 0.8], [1.9, 0]],
        passaBaixo: { f: [[0, 300], [0.45, 1300], [1.9, 280]], q: 1.5 },
        formantes: [{ f: [[0, 400], [0.5, 650], [1.9, 380]], q: 2, g: 2.6 }, { f: 1000, q: 3, g: 1.4 }],
        ruido: 0.65, tremor: [31, 0.5], vibrato: [4, 6], distorcer: 2, vol: 1.6
      });
    },
    elefante(a, d, t) {
      return voz(a, d, t, {
        tipo: 'sawtooth', f0: [[0, 380], [0.1, 570], [0.95, 530], [1.35, 420]],
        env: [[0, 0], [0.05, 1], [1.05, 0.9], [1.35, 0]],
        formantes: [{ f: 1300, q: 4, g: 2.5 }, { f: 2800, q: 5, g: 1.4 }, { f: 650, q: 3, g: 1 }],
        vibrato: [7, 22], ruido: 0.15, distorcer: 4, vol: 0.75
      });
    },
    abelha(a, d, t) {
      return voz(a, d, t, {
        tipo: 'sawtooth', f0: [[0, 205], [0.6, 245], [1.2, 205], [1.8, 230]],
        env: [[0, 0], [0.25, 0.9], [1.5, 0.9], [1.85, 0]],
        passaBaixo: { f: 1600, q: 1 }, formantes: [{ f: 700, q: 2, g: 1.8 }, { f: 1500, q: 3, g: 1 }],
        vibrato: [9, 5], pan: [[0, -0.8], [0.9, 0.8], [1.85, -0.5]], vol: 1.1
      });
    },
    cobra(a, d, t) {
      voz(a, d, t, {
        tipo: null, env: [[0, 0], [0.15, 1], [1.15, 0.8], [1.5, 0]],
        passaAlto: { f: 3600, q: 0.8 }, ruido: 1, vol: 0.9
      });
      return 1.5;
    },
    lobo(a, d, t) {
      return voz(a, d, t, {
        tipo: 'sawtooth', f0: [[0, 290], [0.55, 560], [1.7, 520], [2.3, 320]],
        env: [[0, 0], [0.45, 0.9], [1.8, 0.8], [2.3, 0]],
        passaBaixo: { f: 1100, q: 1 }, formantes: [{ f: [[0, 420], [0.7, 800], [2.3, 380]], q: 3, g: 3 }],
        vibrato: [5, 8], vol: 0.8
      });
    },
    macaco(a, d, t) {
      [0, 0.17, 0.34, 0.51].forEach((dt, i) => voz(a, d, t + dt, {
        tipo: 'sawtooth', f0: [[0, 300 + i * 25], [0.1, 350 + i * 30]],
        env: [[0, 0], [0.015, 1], [0.08, 0.7], [0.12, 0]],
        formantes: U, ruido: 0.1, vol: 1
      }));
      [0.78, 1.04].forEach(dt => voz(a, d, t + dt, {
        tipo: 'sawtooth', f0: [[0, 520], [0.08, 700], [0.22, 560]],
        env: [[0, 0], [0.015, 1], [0.15, 0.8], [0.22, 0]],
        formantes: A, ruido: 0.1, vol: 1
      }));
      return 1.3;
    },
    rato(a, d, t) {
      [0, 0.16, 0.32].forEach(dt => voz(a, d, t + dt, {
        tipo: 'sine', f0: [[0, 3200], [0.04, 3900], [0.09, 3400]],
        env: [[0, 0], [0.01, 1], [0.06, 0.7], [0.09, 0]], vol: 0.4
      }));
      return 0.45;
    },
    grilo(a, d, t) {
      for (let g = 0; g < 4; g++) {
        for (let p = 0; p < 4; p++) {
          voz(a, d, t + g * 0.42 + p * 0.032, {
            tipo: 'sine', f0: 4400,
            env: [[0, 0], [0.004, 1], [0.016, 0.6], [0.022, 0]], vol: 0.4
          });
        }
      }
      return 1.7;
    }
  };

  // ===== Tocar na app =====
  let ctx = null, saida = null, aTocar = null;
  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  // Chamar dentro de um toque (o iPhone/iPad só deixa ligar o som num gesto da criança)
  function preparar() { if (localStorage.getItem('som') !== 'off' && audio()) carregarTodos(); }

  function gerar(id, a, destino, t0) {
    const f = SONS[id];
    return f ? f(a, destino, t0) : 0;
  }

  // ----- Gravações reais -----
  const gravacoes = {}; // id -> AudioBuffer
  const aCarregar = {}; // id -> Promise
  function descodificar(a, dados) {
    return new Promise((ok, falha) => {
      const p = a.decodeAudioData(dados, ok, falha); // forma antiga (Safari antigo) e nova
      if (p && p.then) p.then(ok, falha);
    });
  }
  function carregar(id) {
    const a = audio();
    if (!a || !GRAVADOS.includes(id)) return Promise.reject(new Error('sem gravação'));
    if (gravacoes[id]) return Promise.resolve(gravacoes[id]);
    if (!aCarregar[id]) {
      aCarregar[id] = fetch('sons/animais/' + id + '.mp3')
        .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(d => descodificar(a, d))
        .then(b => (gravacoes[id] = b))
        .catch(e => { delete aCarregar[id]; throw e; });
    }
    return aCarregar[id];
  }
  // Carrega já todas as gravações (chamar depois de um toque)
  const GRAVADOS = ['vaca', 'cao', 'gato', 'ovelha', 'pato', 'galo', 'galinha', 'porco', 'cavalo', 'leao', 'elefante',
    'macaco', 'cobra', 'lobo', 'coruja', 'sapo', 'passaro', 'abelha', 'grilo', 'rato'];
  function carregarTodos() { GRAVADOS.forEach(id => carregar(id).catch(() => null)); }

  let pedido = 0;
  // Toca o som de um animal. Devolve a duração aproximada em segundos (0 se não tocou).
  function tocar(id) {
    if (localStorage.getItem('som') === 'off' || !SONS[id]) return 0;
    const a = audio();
    if (!a) return 0;
    calar();
    const meu = ++pedido;
    saida = a.createGain();
    saida.gain.value = 1;
    saida.connect(a.destination);
    aTocar = saida;
    const destino = saida;
    const tocarBuffer = b => {
      if (meu !== pedido) return;
      const src = a.createBufferSource();
      src.buffer = b;
      src.connect(destino);
      src.start(a.currentTime + 0.02);
      if (window.Musica) Musica.baixar(b.duration + 0.6);
    };
    if (gravacoes[id]) { tocarBuffer(gravacoes[id]); return gravacoes[id].duration; }
    carregar(id).then(tocarBuffer, () => {
      if (meu !== pedido) return;
      const dur = gerar(id, a, destino, a.currentTime + 0.03); // reserva: imitação gerada
      if (window.Musica) Musica.baixar(dur + 0.6);
    });
    return 2;
  }

  function calar() {
    if (!aTocar || !ctx) return;
    const s = aTocar;
    aTocar = null;
    try {
      s.gain.setValueAtTime(s.gain.value, ctx.currentTime);
      s.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.05);
      setTimeout(() => s.disconnect(), 120);
    } catch (e) { /* sem problema */ }
  }

  window.SonsAnimais = { tocar, calar, preparar, gerar, ids: Object.keys(SONS) };
})();

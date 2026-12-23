/* Peças comuns a todos os jogos: sons, festejos, estrelas e progresso guardado. */
(function () {
  'use strict';
  const el = App.el;

  // ===== Sons (gerados no momento, sem ficheiros, funcionam offline) =====
  // iPhone/iPad: por defeito o som da web obedece ao interruptor de silêncio.
  // 1) Safari 16.4+: dizer que a app "reproduz" som (como uma app de música), o que ignora o interruptor.
  // 2) Reserva para iOS mais antigo: um <audio> com silêncio a tocar em ciclo desde o primeiro toque
  //    faz o iOS usar o mesmo modo de "reprodução" para todos os sons da página.
  function modoReproducao() {
    try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) { /* não suportado */ }
  }
  modoReproducao();
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let silencio = null;
  function wavSilencio() {
    const n = 4000, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const txt = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
    txt(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); txt(8, 'WAVE'); txt(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    txt(36, 'data'); v.setUint32(40, n * 2, true);
    return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  }
  function desbloquearSilencioso() {
    modoReproducao();
    if (!IOS || navigator.audioSession || document.hidden) return;
    try {
      if (!silencio) {
        silencio = document.createElement('audio');
        silencio.setAttribute('playsinline', '');
        silencio.setAttribute('x-webkit-airplay', 'deny');
        silencio.loop = true;
        silencio.preload = 'auto';
        silencio.src = wavSilencio();
      }
      if (silencio.paused) silencio.play().catch(() => null);
    } catch (e) { /* sem problema */ }
  }
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(e => document.addEventListener(e, desbloquearSilencioso, true));
  document.addEventListener('visibilitychange', () => {
    if (silencio) { if (document.hidden) silencio.pause(); }
  });

  function nota(freq, inicio, duracao, tipo, volume) {
    const a = Som.contexto();
    if (!a) return;
    const t = a.currentTime + inicio;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = tipo || 'sine';
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume || 0.25, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + duracao + 0.05);
  }

  function som(tipo) {
    if (localStorage.getItem('som') === 'off') return;
    if (window.Musica) Musica.baixar(tipo === 'fim' ? 2 : 1);
    try {
      if (tipo === 'certo') { nota(660, 0, 0.15); nota(880, 0.1, 0.25); }
      else if (tipo === 'errado') { nota(220, 0, 0.25, 'triangle', 0.2); }
      else if (tipo === 'toque') { nota(520, 0, 0.06, 'sine', 0.12); }
      else if (tipo === 'fim') { [523, 659, 784, 1047].forEach((f, i) => nota(f, i * 0.12, 0.3)); }
    } catch (e) { /* sem som, sem problema */ }
  }

  // ===== Festejos: confetis =====
  const CORES = ['#4f7cff', '#2ec4a0', '#ff9f1c', '#ff5d8f', '#9b5de5', '#ffd23f'];
  function confetis(quantos) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const camada = el('div', { class: 'confetis', 'aria-hidden': 'true' });
    for (let i = 0; i < (quantos || 60); i++) {
      const c = el('i');
      c.style.left = Math.random() * 100 + 'vw';
      c.style.background = CORES[i % CORES.length];
      c.style.animationDelay = Math.random() * 0.4 + 's';
      c.style.animationDuration = 1.4 + Math.random() * 1.2 + 's';
      c.style.transform = 'rotate(' + Math.random() * 360 + 'deg)';
      camada.appendChild(c);
    }
    document.body.appendChild(camada);
    setTimeout(() => camada.remove(), 3000);
  }

  // ===== Progresso guardado no dispositivo =====
  function melhor(chave) {
    return Number(localStorage.getItem('estrelas:' + chave) || 0);
  }
  function guardar(chave, estrelas) {
    if (estrelas > melhor(chave)) localStorage.setItem('estrelas:' + chave, String(estrelas));
  }
  function textoEstrelas(n, max) {
    let s = '';
    for (let i = 0; i < (max || 3); i++) s += i < n ? '⭐' : '☆';
    return s;
  }

  // ===== Utilitários =====
  function aleatorio(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }
  function baralhar(lista) {
    const a = lista.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ===== Ecrã de escolha de nível =====
  // niveis: [{ id, nome, icone, descricao, cor }]
  function escolherNivel(ecra, jogoId, texto, niveis, aoEscolher) {
    ecra.replaceChildren();
    ecra.appendChild(el('p', { class: 'subtitulo', text: texto }));
    const grelha = el('div', { class: 'grelha' });
    niveis.forEach(n => {
      const est = melhor(jogoId + ':' + n.id);
      grelha.appendChild(el('button', {
        class: 'cartao cor-' + (n.cor || 'azul'),
        onclick: () => { som('toque'); aoEscolher(n); }
      }, [
        el('span', { class: 'icone', 'aria-hidden': 'true', text: n.icone }),
        el('span', { class: 'nome', text: n.nome }),
        n.descricao ? el('span', { class: 'descricao', text: n.descricao }) : null,
        el('span', { class: 'estrelas-nivel', 'aria-label': est + ' de 3 estrelas', text: textoEstrelas(est) })
      ]));
    });
    ecra.appendChild(grelha);
  }

  // ===== Ecrã final =====
  function ecraFinal(ecra, { estrelas, mensagem, aoRepetir, aoVoltar }) {
    som('fim');
    confetis(80);
    ecra.replaceChildren(el('div', { class: 'final' }, [
      el('div', { class: 'final-estrelas', 'aria-label': estrelas + ' de 3 estrelas', text: textoEstrelas(estrelas) }),
      el('h2', { class: 'final-titulo', text: estrelas === 3 ? 'Fantástico!' : estrelas === 2 ? 'Muito bem!' : 'Boa tentativa!' }),
      el('p', { class: 'final-texto', text: mensagem }),
      el('div', { class: 'final-botoes' }, [
        el('button', { class: 'btn-grande cor-verde', onclick: aoRepetir, text: '🔁 Outra vez' }),
        el('button', { class: 'btn-grande cor-azul', onclick: aoVoltar, text: '🏠 Escolher' })
      ])
    ]));
  }

  // ===== Barra de progresso de uma ronda =====
  function barraProgresso(total) {
    const pontos = [];
    const barra = el('div', { class: 'progresso', 'aria-hidden': 'true' });
    for (let i = 0; i < total; i++) {
      const p = el('span');
      pontos.push(p);
      barra.appendChild(p);
    }
    return {
      el: barra,
      marcar(i, estado) { pontos[i].className = estado; }
    };
  }

  // Altura livre (px) desde o topo de um elemento até ao fundo da zona de conteúdo (#ecra),
  // já sem o espaço de baixo do ecrã nem a barra do iPhone. Serve para jogos que ocupam o ecrã
  // todo caberem sem deslizar.
  function alturaLivre(elemento) {
    const ecra = document.getElementById('ecra');
    if (!ecra) return window.innerHeight - elemento.getBoundingClientRect().top;
    const r = ecra.getBoundingClientRect();
    const fundo = parseFloat(getComputedStyle(ecra).paddingBottom) || 0;
    // conta com o que o ecrã já deslizou, para a medida ser sempre a mesma
    const topo = elemento.getBoundingClientRect().top + ecra.scrollTop;
    return Math.floor(r.top + ecra.clientHeight - fundo - topo);
  }

  // ===== Escolher uma fotografia (galeria ou câmara) =====
  // Sem o atributo "capture": na app instalada no ecrã principal do iPad/iPhone abrir a câmara
  // diretamente pode deixar a app bloqueada (ecrã preto). Assim o iPad mostra o menu
  // Fototeca / Tirar fotografia / Escolher ficheiro.
  // Só abre uma vez de cada vez: um segundo toque logo a seguir é ignorado.
  let fotoAberta = 0;
  function escolherFoto() {
    return new Promise((ok, falha) => {
      const agora = Date.now();
      if (agora - fotoAberta < 1500) { falha(); return; }
      fotoAberta = agora;
      const entrada = document.createElement('input');
      entrada.type = 'file'; entrada.accept = 'image/*'; entrada.style.display = 'none';
      entrada.addEventListener('change', () => {
        const f = entrada.files && entrada.files[0];
        entrada.remove(); fotoAberta = 0;
        if (f) ok(f); else falha();
      });
      document.body.appendChild(entrada);
      entrada.click();
    });
  }

  window.Comum = { escolherFoto, alturaLivre, som, confetis, melhor, guardar, textoEstrelas, aleatorio, baralhar, escolherNivel, ecraFinal, barraProgresso };
})();

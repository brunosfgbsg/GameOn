/* Caminho 3D: motor tridimensional dos caminhos (usa three.js, guardado em js/vendor, funciona sem internet).
 *
 * A câmara fica atrás do Pipo e roda com ele: para ver o resto do caminho é preciso virar.
 * Dedo no ecrã = andar; deslizar o dedo para os lados = virar. Sair do caminho = cair no abismo.
 * Recebe os mesmos níveis que o Caminho 2D (CaminhoMotor) e converte-os para 3D, por isso
 * serve o Caminho Mágico, das Letras, das Contas e o Radical.
 * Com nivel.sempreAnda a personagem corre sozinha e nunca para (o dedo só serve para virar).
 * window.Caminho3D.montar(ecra, nivel, aoTerminar, desafio) -> função de limpeza
 */
(function () {
  'use strict';
  // tamanho do botão de saltar escolhido nas Definições (1 = normal)
  const CHAVE_TAMANHO_SALTAR = 'caminho3d:tamanho-saltar';
  function escalaSaltar() {
    const v = parseFloat(localStorage.getItem(CHAVE_TAMANHO_SALTAR));
    return isFinite(v) ? Math.min(2.2, Math.max(0.6, v)) : 1;
  }
  const el = App.el;
  const C = Comum;
  const M = window.CaminhoMotor;
  if (!M) return;

  const PASSO = 0.5;      // distância entre pontos do caminho
  const RAIO = 0.5;       // raio do Pipo
  const VIDAS = 3;
  const PODERES = M.PODERES;
  const TIPOS_PODER = M.TIPOS_PODER;
  const LIMIARES = M.LIMIARES;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function inteiro(a, b) { return Math.floor(rnd(a, b + 1)); }
  function limitar(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function difAngulo(a, b) { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }

  // ===== Carregar o three.js só quando é preciso =====
  let aCarregar = null;
  function carregarThree() {
    if (window.THREE) return Promise.resolve();
    if (!aCarregar) {
      aCarregar = new Promise((ok, falha) => {
        const s = document.createElement('script');
        s.src = 'js/vendor/three.min.js';
        s.onload = ok;
        s.onerror = () => { aCarregar = null; falha(new Error('three')); };
        document.head.appendChild(s);
      });
    }
    return aCarregar;
  }
  function temWebGL() {
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
    catch (e) { return false; }
  }

  const TEMAS = [
    { ceu: '#5fb8f5', horizonte: '#dff3ff', fundo: '#bfe6ff', caminho: '#f4d58d', relva: '#62c34a', parede: '#8a6a45', nuvem: '#ffffff' },
    { ceu: '#ff8a65', horizonte: '#ffe0b8', fundo: '#ffc9a3', caminho: '#eac497', relva: '#3fae5a', parede: '#6f5a48', nuvem: '#fff1e6' },
    { ceu: '#140b33', horizonte: '#4a3590', fundo: '#2a1d5c', caminho: '#e2cdb0', relva: '#9b7fe0', parede: '#5d4a6e', nuvem: '#7b6bb3', estrelas: true },
    { ceu: '#3a0c05', horizonte: '#e0561d', fundo: '#8a2a10', caminho: '#cdb8a0', relva: '#5b4a42', parede: '#3b2b25', nuvem: '#6b4a40', lava: true },
    { ceu: '#7fc4f0', horizonte: '#f4fbff', fundo: '#d8efff', caminho: '#eef7ff', relva: '#8fd3ff', parede: '#7fa9c9', nuvem: '#ffffff' },
    // doces: bolacha, cobertura cor-de-rosa, nuvens de algodão-doce
    { ceu: '#ff8cc6', horizonte: '#ffe3f1', fundo: '#ffd0e8', caminho: '#f2c58a', relva: '#ff6fb5', parede: '#7a4a2a', nuvem: '#fff0fa' },
    // espaço
    { ceu: '#05031a', horizonte: '#2a1d6b', fundo: '#120a3a', caminho: '#c9c3e6', relva: '#5ef0d0', parede: '#4a4470', nuvem: '#6b5fb0', estrelas: true }
  ];

  // ===== Converter um nível do caminho 2D para 3D =====
  function nivel3D(n, desafio) {
    const seg = n.comprimento / n.velocidade; // duração (segundos) a andar sempre
    const v = n.velocidade / 26;
    const largura = n.largura / 40 + (desafio ? 0.9 : 0.35);
    const esp = n.espaco || 200;
    return {
      largura,
      ponte: Math.max(1.45, n.ponte / 40 + (desafio ? 0.7 : 0.2)),
      velocidade: v,
      comprimento: desafio ? 1600 : seg * v,
      angMin: 0.45 + n.curva / 400,                 // rad
      angMax: 0.8 + n.curva / 180,
      raioMin: esp / 55,
      raioMax: esp / 30,
      rampas: 0.35 + (n.curva - 90) / 200,
      pontes: n.pontes,
      pedras: n.pedras,
      ajuda: n.ajuda >= 30 ? 1.5 : n.ajuda > 0 ? 0.7 : 0,
      tema: window.CaminhoEscolhas ? window.CaminhoEscolhas.tema(n.tema) % TEMAS.length : n.tema % TEMAS.length,
      inimigos: n.inimigos || null,
      sempreAnda: !!n.sempreAnda,    // corre sozinho, sem parar
      aventura: n.aventura || null   // modo aventureiro: buracos para saltar e rampas fortes
    };
  }

  // ===== Gerar o caminho (uma fita no ar, sempre para a frente: nunca se cruza) =====
  function gerarMundo(p, desafio) {
    const pts = [];
    let x = 0, y = 0, z = 0, h = 0;
    const HMAX = 80 * Math.PI / 180;
    const andar = (n, dh, dy, w, ponte, buraco) => {
      for (let k = 0; k < n; k++) {
        h += dh; x += Math.sin(h) * PASSO; z += Math.cos(h) * PASSO; y += dy;
        pts.push({ x, y, z, h, w, ponte, buraco: !!buraco });
      }
    };
    pts.push({ x, y, z, h, w: p.largura + 1.2, ponte: false, buraco: false });
    const A = p.aventura;
    const muros = [];
    // a correr sem parar: quanto mais depressa, mais espaço livre à volta de cada obstáculo
    const folga = n => p.sempreAnda ? Math.round(n * Math.max(1, p.velocidade / 5.5)) : n;
    andar(30, 0, 0, p.largura + 1.2, false);
    while (pts.length * PASSO < p.comprimento) {
      const r = Math.random();
      if (A && A.grandes && pts.length > 60 && Math.random() < A.grandes) {
        // buraco grande: só se passa com duplo salto
        andar(folga(10), 0, 0, p.largura, false);
        // um salto simples (≈ v × 0,84) não chega; o duplo (≈ v × 1,32) chega com folga
        const tam = p.velocidade * rnd(0.88, 0.95) + 0.5;
        andar(Math.round(tam / PASSO), 0, 0, p.largura, false, true);
        andar(folga(12), 0, 0, p.largura, false);
        continue;
      }
      if (A && A.muros && pts.length > 60 && Math.random() < A.muros) {
        // muro alto: também precisa do duplo salto
        andar(folga(12), 0, 0, p.largura, false);
        muros.push(pts.length);
        andar(folga(14), 0, 0, p.largura, false);
        continue;
      }
      if (A && pts.length > 60 && Math.random() < A.buracos) {
        // buraco para saltar (às vezes com degrau: o outro lado mais alto ou mais baixo)
        andar(folga(8), 0, 0, p.largura, false);
        const n = Math.max(2, Math.round(rnd(A.tamMin, A.tamMax) / PASSO));
        let degrau = 0;
        if (A.degraus && Math.random() < 0.5) degrau = Math.random() < 0.5 ? rnd(0.3, 0.6) : -rnd(0.8, 1.8);
        andar(n, 0, degrau / n, p.largura, false, true);
        andar(folga(10), 0, 0, p.largura, false);
        continue;
      }
      if (A && Math.random() < 0.3) {
        // subida ou descida forte
        const n = inteiro(14, 22);
        let sobe = rnd(2, 3.5) * A.rampa * (Math.random() < 0.55 ? 1 : -1);
        if (y + sobe > 14 || y + sobe < -14) sobe = -sobe;
        andar(n, 0, sobe / n, p.largura, false);
        andar(6, 0, 0, p.largura, false);
        continue;
      }
      if (r < 0.2) andar(inteiro(10, 22), 0, 0, p.largura, false);
      else if (r < 0.68) {
        let ang = rnd(p.angMin, p.angMax) * (Math.random() < 0.5 ? -1 : 1);
        if (Math.abs(h + ang) > HMAX) ang = -ang;
        if (Math.abs(h + ang) > HMAX) ang = -Math.sign(h) * rnd(p.angMin, p.angMax) * 0.6;
        const raio = rnd(p.raioMin, p.raioMax);
        const n = Math.max(4, Math.round(Math.abs(ang) * raio / PASSO));
        const dy = Math.random() < p.rampas * 0.5 ? rnd(-1, 1) * 1.4 / n : 0;
        andar(n, ang / n, dy, p.largura, false);
      } else if (r < 0.84 && Math.random() < p.rampas) {
        const n = inteiro(16, 26);
        let sobe = rnd(1.2, 2.6) * (Math.random() < 0.5 ? -1 : 1);
        if (y + sobe > 8 || y + sobe < -8) sobe = -sobe;
        andar(n, 0, sobe / n, p.largura, false);
      } else if (Math.random() < p.pontes && pts.length > 60) {
        andar(5, 0, 0, p.largura, false);
        const n = inteiro(14, 26);
        andar(n, rnd(-1, 1) * 0.35 / n, 0, p.ponte, true);
        andar(5, 0, 0, p.largura, false);
      } else andar(inteiro(8, 16), 0, 0, p.largura, false);
    }
    const iFim = pts.length;
    andar(40, -h / 40, 0, p.largura + 1.4, false); // praça final, já a direito
    // larguras suaves (para as pontes não começarem de repente)
    const wOrig = pts.map(q => q.w);
    for (let i = 0; i < pts.length; i++) {
      let s = 0, c = 0;
      for (let k = -4; k <= 4; k++) { const j = i + k; if (j >= 0 && j < pts.length) { s += wOrig[j]; c++; } }
      pts[i].w = s / c;
    }

    const naPonte = i => pts[Math.max(0, Math.min(pts.length - 1, i))].ponte;
    const pertoPonte = (i, m) => { for (let k = -m; k <= m; k++) if (naPonte(i + k)) return true; return false; };
    const naBuraco = i => pts[Math.max(0, Math.min(pts.length - 1, i))].buraco;
    const pertoBuraco = (i, m) => { for (let k = -m; k <= m; k++) if (naBuraco(i + k)) return true; return muros.some(w => Math.abs(w - i) <= m); };
    // há um buraco ou um muro entre os pontos a e b?
    const obstaculoEntre = (a, b) => { for (let k = Math.max(0, a); k <= b; k++) if (naBuraco(k)) return true; return muros.some(w => w >= a && w <= b); };
    const lado = i => ({ x: -Math.cos(pts[i].h), z: Math.sin(pts[i].h) }); // direita no ecrã
    const pos = (i, o) => { const q = pts[i], R = lado(i); return { x: q.x + R.x * o, y: q.y, z: q.z + R.z * o }; };
    const ocupado = (lista, i, m) => lista.some(it => Math.abs(it.i - i) < m);

    const itens = [];
    // estrelas
    if (!desafio) {
      for (let i = 40; i < iFim - 20; i += inteiro(20, 32)) {
        const w = pts[i].w;
        const o = pts[i].ponte ? 0 : rnd(-1, 1) * (w / 2 - 0.55);
        const onda = Math.random() < 0.35 && !pertoPonte(i, 12);
        for (let j = 0; j < 5; j++) {
          const ii = i + j * 3;
          let oo = onda ? Math.sin(j / 4 * Math.PI) * (w / 2 - 0.55) * (o >= 0 ? -1 : 1) + o * 0.3 : o;
          if (pts[ii].ponte) oo = 0;
          oo = limitar(oo, -(pts[ii].w / 2 - 0.4), pts[ii].w / 2 - 0.4);
          itens.push(Object.assign({ tipo: 'estrela', i: ii, vivo: true, fase: Math.random() * 6 }, pos(ii, oo)));
        }
      }
    }
    for (let k = itens.length - 1; k >= 0; k--) if (pertoBuraco(itens[k].i, 3) || muros.some(m => Math.abs(m - itens[k].i) < 4)) itens.splice(k, 1);
    for (const m of muros) {
      if (m >= iFim - 10) continue;
      itens.push(Object.assign({ tipo: 'muro', i: m, vivo: true, altura: 1.95 }, pos(m, 0)));
      if (!desafio) for (let k = 0; k < 3; k++) {
        const q = pos(m - 3 + k * 3, 0); q.y += 2.7 + (k === 1 ? 0.5 : 0);
        itens.push(Object.assign({ tipo: 'estrela', i: m - 3 + k * 3, vivo: true, fase: Math.random() * 6 }, q));
      }
    }
    // estrelas em arco por cima dos buracos (prémio para quem salta)
    if (!desafio) {
      for (let i = 1; i < pts.length; i++) {
        if (pts[i].buraco && !pts[i - 1].buraco) {
          let j = i; while (j < pts.length && pts[j].buraco) j++;
          const a = i - 2, b = Math.min(pts.length - 1, j + 1);
          for (let k = 0; k < 3; k++) {
            const ii = Math.round(a + (b - a) * (k + 0.5) / 3);
            const q = pos(ii, 0);
            q.y = pts[a].y + (pts[b].y - pts[a].y) * (k + 0.5) / 3 + Math.sin((k + 0.5) / 3 * Math.PI) * 1.3;
            itens.push(Object.assign({ tipo: 'estrela', i: ii, vivo: true, fase: Math.random() * 6 }, q));
          }
        }
      }
    }
    const totalEstrelas = itens.length;

    // linhas de fichas (letras / números)
    const linhas = [];
    if (desafio) {
      for (let i = 50; i < iFim - 30; i += 28) {
        while (pertoPonte(i, 10) || pertoBuraco(i, 12)) i += 4;
        linhas.push({ i, fichas: null, feita: false, passada: false });
      }
    }
    const pertoLinha = (i, m) => linhas.some(l => Math.abs(l.i - i) < m);

    // pedras
    if (p.pedras > 0) {
      for (let i = 60; i < iFim - 30; i += Math.round(rnd(13, 19) / p.pedras / PASSO)) {
        if (pertoPonte(i, 12) || pertoLinha(i, 12) || pertoBuraco(i, folga(14))) continue;
        const w = pts[i].w;
        const raio = Math.min(0.42, w * 0.16);
        const s = Math.random() < 0.5 ? -1 : 1;
        const o = w < 3.6 ? s * (w / 2 - raio * 0.6) : s * rnd(0, w / 2 - raio - 0.1);
        itens.push(Object.assign({ tipo: 'pedra', i, vivo: true, raio }, pos(i, o)));
      }
    }
    // poderes
    let anterior = '';
    for (let i = 70; i < iFim - 40; i += inteiro(desafio ? 70 : 38, desafio ? 100 : 52)) {
      if (pertoPonte(i, 4) || pertoBuraco(i, 10) || pertoLinha(i, 10) || ocupado(itens.filter(t => t.tipo === 'pedra'), i, 8)) continue;
      let tipo;
      do { tipo = TIPOS_PODER[Math.floor(Math.random() * TIPOS_PODER.length)]; } while (tipo === anterior);
      anterior = tipo;
      itens.push(Object.assign({ tipo: 'poder', poder: tipo, i, vivo: true, fase: Math.random() * 6 }, pos(i, rnd(-1, 1) * pts[i].w / 4)));
    }
    // adversários (Radical)
    const inimigos = [];
    if (p.inimigos) {
      const tipos = p.inimigos.tipos, rap = p.inimigos.rapidez;
      let i = 70;
      while (i < iFim - 40) {
        const tipo = tipos[Math.floor(Math.random() * tipos.length)];
        const nasPontes = tipo === 'passaro' || (tipo === 'vento' && p.inimigos.ventoNasPontes);
        const mg = p.inimigos.junto ? 5 : folga(9);  // modo Extremo: adversários mais juntos
        if ((!nasPontes && pertoPonte(i, 6)) || pertoBuraco(i, p.inimigos.junto ? 7 : folga(12)) || ocupado(itens.filter(t => t.tipo !== 'estrela'), i, mg) || ocupado(inimigos, i, mg)) { i += 3; continue; }
        const w = pts[i].w;
        const base = Object.assign({ sub: tipo, i, vivo: true, fase: Math.random() * 6, ativo: false }, pos(i, 0));
        if (tipo === 'joaninha') Object.assign(base, { amp: w / 2 - 0.25, vel: rnd(1.2, 2.2) * (0.8 + rap), raio: 0.35 });
        if (tipo === 'pedregulho') Object.assign(base, { desvio: (Math.random() < 0.5 ? -1 : 1) * Math.max(0, w / 2 - 0.4), vel: rnd(2, 3.2) * rap, raio: 0.35, s: i * PASSO });
        if (tipo === 'passaro') Object.assign(base, { dir: Math.random() < 0.5 ? -1 : 1, vel: rnd(3.2, 4.4) * rap, raio: 0.4, o: 0 });
        if (tipo === 'vento') Object.assign(base, { comp: Math.round(rnd(10, 15) / PASSO), dir: Math.random() < 0.5 ? -1 : 1, forca: rnd(0.8, 1.3) * rap });
        inimigos.push(base);
        i += Math.round(rnd(0.6, 1.4) * 25 / p.inimigos.densidade / PASSO);
      }
    }
    itens.sort((a, b) => a.i - b.i);
    return { pts, iFim, itens, inimigos, linhas, totalEstrelas, lado, pos, naPonte, pertoPonte, naBuraco, pertoBuraco, obstaculoEntre };
  }

  // ===== Texturas desenhadas em canvas (estrelas, poderes, fichas, textos) =====
  const cacheTexturas = new Map();
  function textura(chave, desenhar, tam) {
    if (cacheTexturas.has(chave)) return cacheTexturas.get(chave);
    const c = document.createElement('canvas');
    c.width = c.height = tam || 128;
    desenhar(c.getContext('2d'), c.width);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    cacheTexturas.set(chave, t);
    return t;
  }
  function texturaEmoji(emoji) {
    return textura('e:' + emoji, (g, s) => {
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = Math.round(s * 0.78) + 'px system-ui, "Apple Color Emoji", sans-serif';
      g.fillText(emoji, s / 2, s / 2 + s * 0.04);
    });
  }
  function texturaPoder(tipo) {
    const p = PODERES[tipo];
    return textura('p:' + tipo, (g, s) => {
      g.fillStyle = p.cor; g.globalAlpha = 0.45;
      g.beginPath(); g.arc(s / 2, s / 2, s * 0.48, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1; g.fillStyle = '#fff';
      g.beginPath(); g.arc(s / 2, s / 2, s * 0.38, 0, Math.PI * 2); g.fill();
      g.lineWidth = s * 0.05; g.strokeStyle = p.cor; g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = Math.round(s * 0.42) + 'px system-ui, sans-serif';
      g.fillText(p.icone, s / 2, s / 2 + s * 0.03);
    });
  }
  const CORES_FICHA = ['#4f7cff', '#ff5d8f', '#2ec4a0', '#ff9f1c', '#9b5de5'];
  function texturaFicha(valor, cor) {
    const manuscrita = document.body.classList.contains('letra-manuscrita') && /\p{L}/u.test(String(valor));
    return textura('f:' + valor + cor + manuscrita, (g, s) => {
      g.fillStyle = cor;
      g.beginPath(); g.arc(s / 2, s / 2, s * 0.47, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(s / 2, s / 2, s * 0.38, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2b2d42'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const tam = String(valor).length > 1 ? 0.4 : 0.52;
      g.font = manuscrita ? Math.round(s * tam * 0.9) + 'px "Manuscrita PT", cursive' : '800 ' + Math.round(s * tam) + 'px ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
      g.fillText(String(valor), s / 2, s / 2 + s * 0.03);
    }, 256);
  }
  function texturaTexto(texto, cor) {
    return textura('t:' + texto + cor, (g, s) => {
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '800 ' + Math.round(s * 0.11) + 'px ui-rounded, system-ui, sans-serif';
      g.lineWidth = s * 0.025; g.strokeStyle = 'rgba(0,0,0,0.6)';
      g.strokeText(texto, s / 2, s / 2);
      g.fillStyle = cor; g.fillText(texto, s / 2, s / 2);
    }, 512);
  }
  function texturaXadrez() {
    return textura('xadrez', (g, s) => {
      const n = 8, l = s / n;
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { g.fillStyle = (a + b) % 2 ? '#222' : '#fff'; g.fillRect(a * l, b * l, l, l); }
    });
  }
  function texturaCeu(tema) {
    return textura('ceu:' + tema.ceu, (g, s) => {
      const gr = g.createLinearGradient(0, 0, 0, s);
      gr.addColorStop(0, tema.ceu); gr.addColorStop(0.55, tema.horizonte); gr.addColorStop(1, tema.fundo);
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
    }, 256);
  }

  // ===== Montar o jogo =====
  function montar(ecra, nivelBase, aoTerminar, desafio) {
    ecra.classList.add('ecra-caminho');
    const p = nivel3D(nivelBase, !!desafio);
    const tema = TEMAS[p.tema];

    // ----- DOM: palco, painel e dica (iguais ao caminho 2D) -----
    const vidasEl = el('span', { class: 'cam-vidas', 'aria-label': 'Vidas' });
    // com foto: a cara do jogador também no canto (a câmara mostra as costas)
    function caraHud() {
      const E = window.CaminhoEscolhas, per = E && E.personagem();
      return per && per.foto ? [el('span', { class: 'cam-hud-cara' }, [E.retrato(per, 56)])] : [];
    }
    const enchimentoHud = el('span', { class: 'cam-hud-enchimento' });
    const marcasHud = LIMIARES.map(l => el('span', { class: 'cam-hud-marca', style: 'left:' + (l * 100) + '%', text: '⭐' }));
    const numeroHud = el('b', { text: '0' });
    const estrelasEl = el('span', { class: 'cam-hud-barra', 'aria-label': 'Estrelas apanhadas' }, [
      el('span', { class: 'cam-hud-trilho' }, [enchimentoHud].concat(marcasHud)), numeroHud
    ]);
    const poderesEl = el('div', { class: 'cam-poderes' });
    const barraEl = el('span', { class: 'cam-progresso-eu', 'aria-hidden': 'true' });
    const AUTO = p.sempreAnda;
    const contagemEl = el('b', { class: 'cam-dica-contagem', text: '3' });   // 3, 2, 1… antes de começar a correr
    const dica = el('div', { class: 'cam-dica' + (desafio ? ' cam-dica-baixa' : '') }, AUTO ? [
      el('p', { class: 'cam-dica-mao', 'aria-hidden': 'true', text: '👆' }),
      el('p', { text: 'A personagem corre sozinha e nunca para!' }),
      el('p', { text: 'Desliza o dedo para os lados para virar.' }),
      el('p', { text: 'Toca em ⬆️ Saltar nos obstáculos!' }),
      contagemEl
    ] : [
      el('p', { class: 'cam-dica-mao', 'aria-hidden': 'true', text: '👆' }),
      el('p', { text: 'Mantém o dedo no ecrã para andar.' }),
      el('p', { text: 'Desliza o dedo para os lados para virar.' }),
      nivelBase.aventura ? el('p', { text: 'Toca em ⬆️ Saltar nos buracos!' }) : null,
      nivelBase.aventura ? el('p', { text: 'Arrasta para cima ou baixo para olhar.' }) : null
    ].filter(Boolean));
    const aCarregarEl = el('div', { class: 'cam3d-carregar', text: 'A preparar o mundo 3D… 🌍' });
    const palco = el('div', { class: 'cam-palco cam3d-palco' + (nivelBase.aventura ? ' cam-aventura' : '') + (AUTO ? ' cam-auto' : '') }, [
      el('div', { class: 'cam-hud' }, [vidasEl, estrelasEl, poderesEl].concat(caraHud())),
      desafio ? desafio.el : el('div', { class: 'cam-progresso', 'aria-hidden': 'true' }, [el('span', { class: 'cam-progresso-linha' }), barraEl, el('span', { class: 'cam-progresso-meta', text: '🏁' })]),
      dica,
      aCarregarEl
    ]);
    if (desafio) estrelasEl.hidden = true;
    ecra.appendChild(palco);
    if (window.Musica) Musica.estilo('aventura');

    let ativo = true;
    let limparMundo = null;
    function redimensionarPalco() {
      palco.style.height = Math.max(320, Comum.alturaLivre(palco)) + 'px';
    }
    redimensionarPalco();

    if (!temWebGL()) {
      aCarregarEl.textContent = 'Este aparelho não consegue mostrar 3D. Experimenta os caminhos normais! 🙂';
    } else {
      carregarThree().then(() => {
        if (!ativo) return;
        aCarregarEl.remove();
        limparMundo = criarMundo();
      }).catch(() => {
        aCarregarEl.textContent = 'Não foi possível abrir o 3D. Tenta outra vez com internet.';
      });
    }

    function criarMundo() {
      const T = THREE;
      const mundo = gerarMundo(p, !!desafio);
      const pts = mundo.pts;
      let iFim = desafio ? Infinity : mundo.iFim;

      // ----- Cena -----
      const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.outputColorSpace = T.SRGBColorSpace;
      const canvas = renderer.domElement;
      canvas.className = 'cam-canvas';
      canvas.setAttribute('aria-label', AUTO
        ? 'Caminho em 3D. A personagem corre sozinha: desliza o dedo para os lados para virar.'
        : 'Caminho em 3D. Mantém o dedo no ecrã para andar e desliza para os lados para virar.');
      palco.insertBefore(canvas, palco.firstChild);

      const cena = new T.Scene();
      cena.background = texturaCeu(tema);
      cena.fog = new T.Fog(new T.Color(tema.horizonte), 28, 95);
      const camara = new T.PerspectiveCamera(65, 1, 0.1, 400);
      cena.add(new T.HemisphereLight(0xffffff, new T.Color(tema.parede), 1.6));
      const sol = new T.DirectionalLight(0xffffff, 1.6);
      sol.position.set(20, 40, -10);
      cena.add(sol);

      const descartaveis = [];
      const guardar = o => { descartaveis.push(o); return o; };

      // ----- O caminho (fita com relva, paredes e pontes de madeira) -----
      (function construirCaminho() {
        const pos = [], cor = [];
        const c = new T.Color();
        const corCaminho = new T.Color(tema.caminho), corRelva = new T.Color(tema.relva), corParede = new T.Color(tema.parede);
        const corTabua1 = new T.Color('#a4703d'), corTabua2 = new T.Color('#8a5c30'), corBaixo = corParede.clone().multiplyScalar(0.6);
        const tri = (a, b, d, ca, cb, cd) => { pos.push(a.x, a.y, a.z, b.x, b.y, b.z, d.x, d.y, d.z); cor.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cd.r, cd.g, cd.b); };
        const quad = (a, b, d, e, ca, cb) => { tri(a, b, d, ca, ca, cb); tri(b, e, d, ca, cb, cb); };
        const P = (i, o, dy) => { const q = pts[i], R = mundo.lado(i); return { x: q.x + R.x * o, y: q.y + (dy || 0), z: q.z + R.z * o }; };
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1];
          const ponte = a.ponte && b.ponte;
          if (a.buraco || b.buraco) {
            // tampa a terra na beira do buraco
            const j = a.buraco ? i + 1 : i;
            if (a.buraco !== b.buraco) {
              const q = pts[j];
              quad(P(j, -q.w / 2 - 0.2, -1.8), P(j, q.w / 2 + 0.2, -1.8), P(j, -q.w / 2 - 0.2, 0), P(j, q.w / 2 + 0.2, 0), corBaixo, corParede);
            }
            continue;
          }
          if (ponte) {
            const tab = i % 2 ? corTabua1 : corTabua2;
            quad(P(i, -a.w / 2), P(i, a.w / 2), P(i + 1, -b.w / 2), P(i + 1, b.w / 2), tab, tab);
            const lado1 = corTabua2.clone().multiplyScalar(0.7);
            quad(P(i, -a.w / 2, -0.25), P(i, -a.w / 2), P(i + 1, -b.w / 2, -0.25), P(i + 1, -b.w / 2), lado1, lado1);
            quad(P(i, a.w / 2), P(i, a.w / 2, -0.25), P(i + 1, b.w / 2), P(i + 1, b.w / 2, -0.25), lado1, lado1);
            quad(P(i, a.w / 2, -0.25), P(i, -a.w / 2, -0.25), P(i + 1, b.w / 2, -0.25), P(i + 1, -b.w / 2, -0.25), lado1, lado1);
          } else {
            c.copy(corCaminho).multiplyScalar(Math.floor(i / 4) % 2 ? 1 : 0.95);
            const fim = i >= mundo.iFim + 5 && i <= mundo.iFim + 7 && !desafio;
            if (fim) c.set(i % 2 ? '#222' : '#fff');
            quad(P(i, -a.w / 2 + 0.12), P(i, a.w / 2 - 0.12), P(i + 1, -b.w / 2 + 0.12), P(i + 1, b.w / 2 - 0.12), c, c);
            // relva nas beiras
            quad(P(i, -a.w / 2 - 0.2, -0.03), P(i, -a.w / 2 + 0.12), P(i + 1, -b.w / 2 - 0.2, -0.03), P(i + 1, -b.w / 2 + 0.12), corRelva, corRelva);
            quad(P(i, a.w / 2 - 0.12), P(i, a.w / 2 + 0.2, -0.03), P(i + 1, b.w / 2 - 0.12), P(i + 1, b.w / 2 + 0.2, -0.03), corRelva, corRelva);
            // paredes de terra
            quad(P(i, -a.w / 2 - 0.2, -1.8), P(i, -a.w / 2 - 0.2, -0.03), P(i + 1, -b.w / 2 - 0.2, -1.8), P(i + 1, -b.w / 2 - 0.2, -0.03), corBaixo, corParede);
            quad(P(i, a.w / 2 + 0.2, -0.03), P(i, a.w / 2 + 0.2, -1.8), P(i + 1, b.w / 2 + 0.2, -0.03), P(i + 1, b.w / 2 + 0.2, -1.8), corParede, corBaixo);
            quad(P(i, a.w / 2 + 0.2, -1.8), P(i, -a.w / 2 - 0.2, -1.8), P(i + 1, b.w / 2 + 0.2, -1.8), P(i + 1, -b.w / 2 - 0.2, -1.8), corBaixo, corBaixo);
          }
        }
        const g = guardar(new T.BufferGeometry());
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new T.Float32BufferAttribute(cor, 3));
        g.computeVertexNormals();
        const mat = guardar(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
        cena.add(new T.Mesh(g, mat));

        // postes e cordas das pontes
        const postes = [];
        for (let i = 0; i < pts.length; i += 4) if (pts[i].ponte) postes.push(i);
        if (postes.length) {
          const gp = guardar(new T.CylinderGeometry(0.06, 0.06, 0.7, 6));
          const mp = guardar(new T.MeshLambertMaterial({ color: '#6d4523' }));
          const inst = new T.InstancedMesh(gp, mp, postes.length * 2);
          const o = new T.Object3D();
          let k = 0;
          for (const i of postes) for (const s of [-1, 1]) {
            const q = P(i, s * (pts[i].w / 2 - 0.02), 0.35);
            o.position.set(q.x, q.y, q.z); o.updateMatrix(); inst.setMatrixAt(k++, o.matrix);
          }
          cena.add(inst);
          const mc = guardar(new T.LineBasicMaterial({ color: '#f1dfb5' }));
          for (const s of [-1, 1]) {
            let atual = [];
            const fechar = () => {
              if (atual.length > 1) { const gl = guardar(new T.BufferGeometry().setFromPoints(atual)); cena.add(new T.Line(gl, mc)); }
              atual = [];
            };
            for (let i = 0; i < pts.length; i++) {
              if (pts[i].ponte) { const q = P(i, s * (pts[i].w / 2 - 0.02), 0.68); atual.push(new T.Vector3(q.x, q.y, q.z)); } else fechar();
            }
            fechar();
          }
        }
      })();

      // ----- Meta (arco com bandeira aos quadrados) -----
      let arcoMeta = null;
      function porMeta(i) {
        i = Math.min(i, pts.length - 2);
        const q = pts[i], w = q.w + 0.4;
        const grupo = new T.Group();
        const gp = guardar(new T.CylinderGeometry(0.12, 0.12, 2.6, 8));
        const mp = guardar(new T.MeshLambertMaterial({ color: '#ffffff' }));
        for (const s of [-1, 1]) { const m = new T.Mesh(gp, mp); m.position.set(s * w / 2, 1.3, 0); grupo.add(m); }
        const gb = guardar(new T.BoxGeometry(w + 0.3, 0.6, 0.12));
        const mb = guardar(new T.MeshBasicMaterial({ map: texturaXadrez() }));
        const banda = new T.Mesh(gb, mb); banda.position.set(0, 2.5, 0); grupo.add(banda);
        grupo.position.set(q.x, q.y, q.z);
        grupo.rotation.y = q.h;
        cena.add(grupo);
        arcoMeta = { grupo, i };
      }
      if (!desafio) porMeta(mundo.iFim + 6);

      // ----- Nuvens, estrelas do céu, lava -----
      const nuvens = [];
      (function decorar() {
        const gs = guardar(new T.IcosahedronGeometry(1, 1));
        const ms = guardar(new T.MeshLambertMaterial({ color: tema.nuvem, flatShading: true }));
        for (let k = 0; k < 45; k++) {
          const i = inteiro(0, pts.length - 1), q = pts[i], R = mundo.lado(i);
          const lateral = (Math.random() < 0.5 ? -1 : 1) * rnd(8, 40);
          const nuvem = new T.Group();
          const n = inteiro(3, 5);
          for (let j = 0; j < n; j++) {
            const m = new T.Mesh(gs, ms);
            const r = rnd(1, 2.4);
            m.scale.set(r * 1.4, r * 0.8, r);
            m.position.set(j * 1.6 - n * 0.8, rnd(-0.4, 0.4), rnd(-0.8, 0.8));
            nuvem.add(m);
          }
          nuvem.position.set(q.x + R.x * lateral, q.y + (Math.random() < 0.7 ? rnd(-22, -6) : rnd(4, 10)), q.z + R.z * lateral);
          nuvem.rotation.y = rnd(0, 6);
          cena.add(nuvem);
          nuvens.push(nuvem);
        }
        if (tema.estrelas) {
          const v = [];
          for (let k = 0; k < 500; k++) {
            const a = rnd(0, Math.PI * 2), b = rnd(-0.3, 1.2), r = 300;
            v.push(Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r);
          }
          const g = guardar(new T.BufferGeometry());
          g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
          const estrelasCeu = new T.Points(g, guardar(new T.PointsMaterial({ color: 0xffffff, size: 1.6, fog: false })));
          estrelasCeu.userData.segue = true;
          cena.add(estrelasCeu);
          descartaveis.push({ dispose() {} });
          mundo.ceu = estrelasCeu;
        }
        if (tema.lava) {
          const g = guardar(new T.PlaneGeometry(900, 900));
          const lava = new T.Mesh(g, guardar(new T.MeshBasicMaterial({ color: '#ff5a1f' })));
          lava.rotation.x = -Math.PI / 2;
          lava.position.y = -26;
          cena.add(lava);
          mundo.lava = lava;
        }
      })();

      // ----- Objetos: estrelas, poderes, pedras -----
      const matSprite = (map) => guardar(new T.SpriteMaterial({ map, transparent: true, depthWrite: false }));
      const matEstrela = matSprite(texturaEmoji('⭐'));
      const gPedra = guardar(new T.DodecahedronGeometry(1, 0));
      const mPedra = guardar(new T.MeshLambertMaterial({ color: '#8d8f9c', flatShading: true }));
      const gCaixa = guardar(new T.BoxGeometry(1, 1, 1));
      const mCaixa = guardar(new T.MeshLambertMaterial({ color: '#d08a45' }));
      const mTabua = guardar(new T.MeshLambertMaterial({ color: '#8a5326' }));
      for (const it of mundo.itens) {
        if (it.tipo === 'estrela') {
          it.obj = new T.Sprite(matEstrela); it.obj.scale.set(0.8, 0.8, 1);
          it.obj.position.set(it.x, it.y + 0.7, it.z);
        } else if (it.tipo === 'poder') {
          it.obj = new T.Sprite(matSprite(texturaPoder(it.poder))); it.obj.scale.set(1.05, 1.05, 1);
          it.obj.position.set(it.x, it.y + 0.8, it.z);
        } else if (it.tipo === 'muro') {
          // muro de caixotes, da largura do caminho
          const q = pts[it.i], w = q.w + 0.3;
          it.obj = new T.Group();
          const caixa = new T.Mesh(gCaixa, mCaixa); caixa.scale.set(w, it.altura, 0.6); caixa.position.y = it.altura / 2; it.obj.add(caixa);
          for (const yy of [0.35, it.altura - 0.2]) { const tabua = new T.Mesh(gCaixa, mTabua); tabua.scale.set(w + 0.04, 0.16, 0.64); tabua.position.y = yy; it.obj.add(tabua); }
          for (const xx of [-w / 2 + 0.1, w / 2 - 0.1]) { const poste = new T.Mesh(gCaixa, mTabua); poste.scale.set(0.16, it.altura, 0.64); poste.position.set(xx, it.altura / 2, 0); it.obj.add(poste); }
          it.obj.position.set(it.x, it.y, it.z);
          it.obj.rotation.y = q.h;
        } else if (it.tipo === 'pedra') {
          it.obj = new T.Mesh(gPedra, mPedra);
          it.obj.scale.set(it.raio, it.raio * 0.85, it.raio);
          it.obj.rotation.set(rnd(0, 3), rnd(0, 3), 0);
          it.obj.position.set(it.x, it.y + it.raio * 0.6, it.z);
        }
        if (it.obj) cena.add(it.obj);
      }

      // ----- Adversários -----
      const matJoaninha = matSprite(texturaEmoji('🐞'));
      const matPassaro = matSprite(texturaEmoji('🦅'));
      const matVento = matSprite(texturaEmoji('💨'));
      const gRisco = guardar(new T.BoxGeometry(0.06, 0.06, 0.9));
      const mRisco = guardar(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }));
      const mPedregulho = guardar(new T.MeshLambertMaterial({ color: '#7d6a5a', flatShading: true }));
      for (const it of mundo.inimigos) {
        if (it.sub === 'joaninha') { it.obj = new T.Sprite(matJoaninha); it.obj.scale.set(0.9, 0.9, 1); }
        else if (it.sub === 'passaro') { it.obj = new T.Sprite(matPassaro); it.obj.scale.set(1.2, 1.2, 1); }
        else if (it.sub === 'pedregulho') { it.obj = new T.Mesh(gPedra, mPedregulho); it.obj.scale.setScalar(it.raio * 1.1); }
        else if (it.sub === 'vento') {
          it.obj = new T.Group();
          it.riscos = [];
          for (let k = 0; k < 10; k++) {
            const r = new T.Mesh(gRisco, mRisco);
            r.userData = { j: inteiro(0, it.comp), f: Math.random() };
            it.obj.add(r); it.riscos.push(r);
          }
          const icone = new T.Sprite(matVento); icone.scale.set(1.1, 1.1, 1);
          if (it.dir > 0) icone.material = guardar(new T.SpriteMaterial({ map: texturaEmoji('💨'), transparent: true, depthWrite: false, rotation: Math.PI }));
          it.icone = icone; cena.add(icone);
        }
        cena.add(it.obj);
      }

      // ----- O Pipo -----
      const pipo3 = new T.Group();
      // a personagem escolhida (o Pipo ou um amigo); o nome pipo ficou para o estado
      const PER = window.CaminhoEscolhas ? window.CaminhoEscolhas.personagem() : { corpo: '#ff9f1c', barriga: '#ffe0b0', pes: '#e07b00', orelha: 'gato', dentro: '#ffc6d9', cauda: 'gato' };
      const mat = c => guardar(new T.MeshLambertMaterial({ color: c }));
      const laranja = mat(PER.corpo), creme = mat(PER.barriga), rosa = mat(PER.dentro || PER.barriga);
      const branco = mat('#ffffff'), escuro = mat('#2b2d42'), matPes = mat(PER.pes), amarelo = mat('#ff9f1c');
      const gEsfera = guardar(new T.SphereGeometry(1, 20, 14));
      const gCone = guardar(new T.ConeGeometry(1, 1, 12));
      const peca = (g, m, sx, sy, sz, x, y, z) => { const o = new T.Mesh(g, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); pipo3.add(o); return o; };
      const corpo = new T.Mesh(gEsfera, laranja); corpo.scale.setScalar(RAIO); pipo3.add(corpo);
      // com foto não há barriga: ficava à frente e tapava a cara do jogador
      if (PER.foto) { /* só a foto */ }
      else if (PER.barrigaGrande) peca(gEsfera, creme, 0.38, 0.38, 0.2, 0, -0.05, 0.36);
      else peca(gEsfera, creme, 0.32, 0.3, 0.2, 0, -0.1, 0.38);
      const olhoY = PER.olhosAltos ? 0.38 : 0.1, olhoZ = PER.olhosAltos ? 0.32 : 0.44, olhoX = PER.olhosAltos ? 0.2 : 0.17;
      for (const s of [-1, 1]) {
        if (PER.orelha === 'gato') {
          const orelha = peca(gCone, laranja, 0.16, 0.32, 0.12, s * 0.26, 0.5, 0); orelha.rotation.z = -s * 0.35;
          const dentro = peca(gCone, rosa, 0.09, 0.2, 0.05, s * 0.26, 0.47, 0.05); dentro.rotation.z = -s * 0.35;
        } else if (PER.orelha === 'coelho') {
          const orelha = peca(gEsfera, laranja, 0.1, 0.36, 0.07, s * 0.17, 0.72, -0.02); orelha.rotation.z = -s * 0.15;
          const dentro = peca(gEsfera, rosa, 0.05, 0.26, 0.03, s * 0.17, 0.72, 0.04); dentro.rotation.z = -s * 0.15;
        } else if (PER.orelha === 'urso') {
          peca(gEsfera, laranja, 0.16, 0.16, 0.1, s * 0.32, 0.4, 0);
          peca(gEsfera, rosa, 0.09, 0.09, 0.05, s * 0.32, 0.4, 0.07);
        } else if (PER.orelha === 'sapo') {
          peca(gEsfera, laranja, 0.17, 0.17, 0.17, s * olhoX, olhoY, 0.22);
        } else if (PER.orelha === 'chifres') {
          const c = peca(gCone, rosa, 0.07, 0.2, 0.07, s * 0.17, 0.55, 0.05); c.rotation.z = -s * 0.25;
        }
        if (PER.foto) continue;
        peca(gEsfera, branco, 0.11, 0.13, 0.06, s * olhoX, olhoY, olhoZ);
        peca(gEsfera, escuro, 0.06, 0.07, 0.04, s * olhoX, olhoY - 0.01, olhoZ + 0.05);
      }
      // a cara do jogador (foto) à frente da cabeça
      if (PER.foto) {
        const tc = document.createElement('canvas'); tc.width = tc.height = 256;
        const texFoto = guardar(new T.CanvasTexture(tc)); texFoto.colorSpace = T.SRGBColorSpace;
        const pintarFoto = () => {
          const g = tc.getContext('2d');
          g.fillStyle = '#ffffff'; g.beginPath(); g.arc(128, 128, 128, 0, Math.PI * 2); g.fill();
          g.save(); g.beginPath(); g.arc(128, 128, 116, 0, Math.PI * 2); g.clip();
          g.drawImage(PER.foto, 12, 12, 232, 232); g.restore();
          texFoto.needsUpdate = true;
        };
        if (PER.foto.complete && PER.foto.naturalWidth) pintarFoto(); else PER.foto.addEventListener('load', pintarFoto, { once: true });
        // um pedaço de esfera colado à cara (curvo como o corpo), virado para a frente (+z)
        const A = 1.25;
        const gCara = guardar(new T.SphereGeometry(RAIO * 1.02, 24, 24, Math.PI / 2 - A / 2, A, Math.PI / 2 - A / 2 - 0.12, A));
        pipo3.add(new T.Mesh(gCara, guardar(new T.MeshBasicMaterial({ map: texFoto, transparent: true }))));
        // e por cima da cabeça, sempre virada para a câmara (que fica atrás da personagem)
        const balao = new T.Sprite(guardar(new T.SpriteMaterial({ map: texFoto, transparent: true, depthWrite: false })));
        balao.scale.set(0.72, 0.72, 1); balao.position.set(0, PER.orelha === 'coelho' ? 1.35 : 1.12, 0);
        balao.renderOrder = 2; pipo3.add(balao);
      }
      if (PER.bico) for (const s of [-1, 1]) { const asa = peca(gEsfera, laranja, 0.07, 0.3, 0.16, s * 0.5, -0.05, -0.02); asa.rotation.z = s * 0.3; }
      if (PER.bico && !PER.foto) { const bico = peca(gCone, amarelo, 0.08, 0.16, 0.06, 0, -0.04, 0.52); bico.rotation.x = Math.PI / 2; }
      if (PER.orelha === 'chifres') for (const a of [0.45, 0.95, 1.45]) { const e = peca(gCone, matPes, 0.07, 0.18, 0.07, 0, 0.52 * Math.cos(a), -0.52 * Math.sin(a)); e.rotation.x = -a; }
      if (PER.cauda === 'gato') peca(gEsfera, laranja, 0.12, 0.12, 0.25, 0, -0.15, -0.5);
      else if (PER.cauda === 'pompom') peca(gEsfera, PER.orelha === 'coelho' ? branco : laranja, 0.13, 0.13, 0.13, 0, -0.15, -0.5);
      else if (PER.cauda === 'dino') { const c = peca(gCone, laranja, 0.16, 0.45, 0.16, 0, -0.25, -0.6); c.rotation.x = -Math.PI / 2 - 0.3; }
      const pes = [-1, 1].map(s => { const m = new T.Mesh(gEsfera, matPes); m.scale.set(0.15, 0.1, 0.2); m.position.set(s * 0.22, -0.48, 0.05); pipo3.add(m); return m; });
      const bolha = new T.Mesh(gEsfera, guardar(new T.MeshLambertMaterial({ color: '#bfeaff', transparent: true, opacity: 0.35, depthWrite: false })));
      bolha.scale.setScalar(0.85); bolha.visible = false; pipo3.add(bolha);
      cena.add(pipo3);
      const sombra = new T.Mesh(guardar(new T.CircleGeometry(0.5, 20)), guardar(new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false })));
      sombra.rotation.x = -Math.PI / 2;
      cena.add(sombra);

      // ----- Estado -----
      const pipo = { x: pts[4].x, z: pts[4].z, y: pts[4].y, psi: 0, v: 0, escala: 1, i: 4, lat: 0, passo: 0, vy: 0 };
      const poder = { gigante: 0, pequeno: 0, rapido: 0, iman: 0, bolha: 0 };
      let vidas = VIDAS, apanhadas = 0, quedas = 0;
      let estado = 'jogar', tEstado = 0, atordoado = 0, invencivel = 0, tremer = 0;
      let camYaw = 0;
      // saltos (modo aventureiro)
      const AV = p.aventura;
      const GRAV = 20, SALTO = 8.4;
      let saltoDuplo = false, avisouDuplo = false, avisoMuro = 0;
      let noChao = true, tempoNoAr = 0, pedidoSalto = 0, ultimoSeguro = 4, olhar = 0, olharDedo = 0, camAlvoY = pts[4].y;
      let segurar = false, dedoId = null, dedoX = 0, dedoY = 0, viragem = 0;
      let espera = AUTO ? 3.6 : 0;   // contagem antes de começar a correr sozinho
      const apresentacao = 1.8;      // no início a câmara mostra a cara da personagem e dá a volta
      let apresentar = AUTO ? apresentacao : 0;
      const teclas = {};
      const efeitos = [];

      function localizar(x, z) {
        let melhor = pipo.i, md = Infinity;
        const a = Math.max(0, pipo.i - 30), b = Math.min(pts.length - 2, pipo.i + 30);
        for (let i = a; i <= b; i++) { const dx = pts[i].x - x, dz = pts[i].z - z, d = dx * dx + dz * dz; if (d < md) { md = d; melhor = i; } }
        const i = Math.min(melhor, pts.length - 2);
        const q = pts[i], r = pts[i + 1];
        const ex = r.x - q.x, ez = r.z - q.z;
        const t = limitar(((x - q.x) * ex + (z - q.z) * ez) / (ex * ex + ez * ez), 0, 1);
        const cx = q.x + ex * t, cz = q.z + ez * t;
        const R = mundo.lado(i);
        return { i, t, lat: (x - cx) * R.x + (z - cz) * R.z, y: q.y + (r.y - q.y) * t, w: q.w + (r.w - q.w) * t, h: q.h + (r.h - q.h) * t, buraco: t < 0.5 ? q.buraco : r.buraco };
      }

      // ----- Comandos -----
      let W = 1, H = 1;
      function redimensionar() {
        redimensionarPalco();
        W = palco.clientWidth; H = palco.clientHeight;
        renderer.setSize(W, H, false);
        camara.aspect = W / H;
        camara.fov = W < H ? 72 : 60;
        camara.updateProjectionMatrix();
      }
      redimensionar();
      window.addEventListener('resize', redimensionar);

      function baixar(e) {
        if (dedoId !== null) return;
        e.preventDefault();
        dedoId = e.pointerId; dedoX = e.clientX; dedoY = e.clientY; segurar = true;
        try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ok */ }
        if (!AUTO) dica.classList.add('escondida');
      }
      function mover(e) {
        if (e.pointerId !== dedoId) return;
        e.preventDefault();
        if (estado === 'jogar') viragem += (e.clientX - dedoX) * 2.6 / Math.max(320, Math.min(W, 900));
        // arrastar para cima/baixo: o Pipo olha para cima/baixo
        if (AV && !AUTO) olharDedo = limitar(olharDedo + (e.clientY - dedoY) * 6 / Math.max(320, Math.min(H, 900)), -3, 3);
        dedoX = e.clientX; dedoY = e.clientY;
      }
      function largar(e) { if (e.pointerId === dedoId) { dedoId = null; segurar = false; } }
      canvas.addEventListener('pointerdown', baixar);
      canvas.addEventListener('pointermove', mover);
      canvas.addEventListener('pointerup', largar);
      canvas.addEventListener('pointercancel', largar);
      canvas.addEventListener('contextmenu', e => e.preventDefault());
      const TECLAS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'w', 'a', 'd', 's'];
      const teclaBaixo = e => {
        if (!TECLAS.includes(e.key)) return;
        e.preventDefault();
        if (AV && e.key === ' ' && !e.repeat) pedidoSalto = 0.18;
        teclas[e.key] = true; if (!AUTO) dica.classList.add('escondida');
      };
      const teclaCima = e => { if (TECLAS.includes(e.key)) teclas[e.key] = false; };
      window.addEventListener('keydown', teclaBaixo);
      window.addEventListener('keyup', teclaCima);
      let botaoSaltar = null;
      if (AV) {
        botaoSaltar = el('button', { class: 'cam3d-saltar', type: 'button', 'aria-label': 'Saltar' }, [
          el('span', { class: 'cam3d-saltar-seta', 'aria-hidden': 'true', text: '⬆️' }), el('span', { text: 'Saltar' })
        ]);
        botaoSaltar.addEventListener('pointerdown', e => {
          e.preventDefault(); e.stopPropagation();
          pedidoSalto = 0.18;
          botaoSaltar.classList.add('carregado');
          setTimeout(() => botaoSaltar && botaoSaltar.classList.remove('carregado'), 150);
        });
        botaoSaltar.addEventListener('contextmenu', e => e.preventDefault());
        botaoSaltar.style.setProperty('--escala-saltar', escalaSaltar());
        // pegadinha para mudar o botão de sítio (a posição fica guardada)
        const pega = el('span', { class: 'cam3d-saltar-pega', 'aria-label': 'Mudar o botão de sítio', text: '✥' });
        botaoSaltar.appendChild(pega);
        const CHAVE = 'caminho3d:botao-saltar';
        const colocar = (fx, fy) => {
          botaoSaltar.style.left = (fx * 100) + '%'; botaoSaltar.style.top = (fy * 100) + '%';
          botaoSaltar.style.right = 'auto'; botaoSaltar.style.bottom = 'auto';
          botaoSaltar.classList.add('posto');
        };
        try { const g = JSON.parse(localStorage.getItem(CHAVE)); if (g && isFinite(g.x) && isFinite(g.y)) colocar(g.x, g.y); } catch (_) { /* ok */ }
        let arrasto = null;
        pega.addEventListener('pointerdown', e => {
          e.preventDefault(); e.stopPropagation();
          arrasto = e.pointerId;
          try { pega.setPointerCapture(e.pointerId); } catch (_) { /* ok */ }
          botaoSaltar.classList.add('a-mover');
        });
        pega.addEventListener('pointermove', e => {
          if (e.pointerId !== arrasto) return;
          e.preventDefault();
          const r = palco.getBoundingClientRect(), b = botaoSaltar.getBoundingClientRect();
          const mx = b.width / 2 / r.width, my = b.height / 2 / r.height;
          const fx = limitar((e.clientX - r.left) / r.width, mx, 1 - mx);
          const fy = limitar((e.clientY - r.top) / r.height, my + 0.08, 1 - my);
          colocar(fx, fy);
          botaoSaltar.dataset.x = fx; botaoSaltar.dataset.y = fy;
        });
        const largarPega = e => {
          if (e.pointerId !== arrasto) return;
          arrasto = null; botaoSaltar.classList.remove('a-mover');
          if (botaoSaltar.dataset.x) { try { localStorage.setItem(CHAVE, JSON.stringify({ x: +botaoSaltar.dataset.x, y: +botaoSaltar.dataset.y })); } catch (_) { /* ok */ } }
        };
        pega.addEventListener('pointerup', largarPega);
        pega.addEventListener('pointercancel', largarPega);
        palco.appendChild(botaoSaltar);
        // botão maior do que quando foi posto: não pode ficar com um bocado fora do ecrã
        requestAnimationFrame(() => {
          if (!botaoSaltar || !botaoSaltar.classList.contains('posto')) return;
          const r = palco.getBoundingClientRect(), b = botaoSaltar.getBoundingClientRect();
          if (!r.width || !r.height) return;
          const mx = b.width / 2 / r.width, my = b.height / 2 / r.height;
          const fx = parseFloat(botaoSaltar.style.left) / 100, fy = parseFloat(botaoSaltar.style.top) / 100;
          colocar(limitar(fx, mx, 1 - mx), limitar(fy, Math.min(0.5, my + 0.08), 1 - my));
        });
      }
      const visibilidade = () => { if (document.hidden) { segurar = false; dedoId = null; for (const k in teclas) teclas[k] = false; if (AUTO && estado === 'jogar') prepararPartida(2.6); } };
      document.addEventListener('visibilitychange', visibilidade);

      // ----- Efeitos (texto a subir, faíscas) -----
      const gFaisca = guardar(new T.SphereGeometry(0.07, 6, 4));
      function texto(t, cor) {
        const s = new T.Sprite(guardar(new T.SpriteMaterial({ map: texturaTexto(t, cor || '#fff'), transparent: true, depthWrite: false, depthTest: false })));
        s.scale.set(4, 4, 1);
        s.position.set(pipo.x, pipo.y + 1.6, pipo.z);
        s.renderOrder = 10;
        cena.add(s);
        efeitos.push({ obj: s, vida: 1.3, tipo: 'texto' });
      }
      function faiscas(x, y, z, cor, n) {
        const m = guardar(new T.MeshBasicMaterial({ color: cor }));
        for (let k = 0; k < n; k++) {
          const f = new T.Mesh(gFaisca, m);
          f.position.set(x, y, z);
          cena.add(f);
          efeitos.push({ obj: f, vida: rnd(0.4, 0.8), v: new T.Vector3(rnd(-3, 3), rnd(1, 4), rnd(-3, 3)), tipo: 'faisca' });
        }
      }

      // (a correr sozinho) contagem antes de arrancar
      function prepararPartida(seg) {
        espera = Math.max(espera, seg);
        viragem = 0; pedidoSalto = 0;
        dica.replaceChildren(contagemEl);
        dica.classList.remove('escondida');
      }
      // (a correr sozinho) bateu num obstáculo: parte-o, perde estrelas e abranda, mas nunca para
      function tropecar(it, nome, perde) {
        it.vivo = false; cena.remove(it.obj);
        faiscas(it.x, it.y + 0.5, it.z, '#d9b38c', 14);
        if (invencivel > 0) return;
        const n = Math.min(perde, apanhadas);
        apanhadas -= n;
        atordoado = 0.6; invencivel = 1; tremer = 0.35;
        C.som('errado');
        if (navigator.vibrate) navigator.vibrate(90);
        texto(n ? nome + ' −' + n + ' ⭐' : nome, '#ffffff');
      }

      function voltarAoSeguro(i) {
        // recua até um bocado de chão firme, antes do buraco (a correr sozinho, com espaço para reagir)
        if (AUTO) while (i > 4 && (mundo.pertoPonte(i, 2) || mundo.obstaculoEntre(i - 3, i + Math.round(p.velocidade * 1.2 / PASSO)))) i--;
        else while (i > 4 && mundo.pertoBuraco(i, 6)) i--;
        const q = pts[i];
        Object.assign(pipo, { x: q.x, z: q.z, y: q.y, i, psi: q.h, v: 0, vy: 0, lat: 0 });
        camYaw = q.h; noChao = true; tempoNoAr = 0; pedidoSalto = 0; camAlvoY = q.y;
      }
      const queda = { y0: 0, rx: 0, rz: 0 };

      // sons do salto e da queda (sintetizados)
      function somLigado() { try { return localStorage.getItem('som') !== 'off'; } catch (_) { return true; } }
      function contexto() {
        return somLigado() ? Som.contexto() : null;
      }
      function apito(f0, f1, dur, vol, tipo) {
        const a = contexto(); if (!a) return;
        const o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime;
        o.type = tipo || 'sine';
        o.frequency.setValueAtTime(f0, t0);
        o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(vol, t0 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g); g.connect(a.destination);
        o.start(t0); o.stop(t0 + dur + 0.05);
      }
      function somSalto(duplo) { if (duplo) apito(520, 1250, 0.25, 0.18, 'triangle'); else apito(320, 720, 0.22, 0.18, 'triangle'); }
      function somQueda() { apito(1400, 160, 1.9, 0.12, 'sine'); }

      function apanharPoder(tipo) {
        if (tipo === 'gigante') poder.pequeno = 0;
        if (tipo === 'pequeno') poder.gigante = 0;
        poder[tipo] = PODERES[tipo].duracao;
        C.som('certo');
        texto(PODERES[tipo].nome, PODERES[tipo].cor);
        faiscas(pipo.x, pipo.y + 0.5, pipo.z, PODERES[tipo].cor, 14);
      }
      function levarToque(it, nome) {
        if (poder.gigante > 0) {
          it.vivo = false; cena.remove(it.obj); if (it.icone) cena.remove(it.icone);
          C.som('certo'); texto('Pum!', '#ff5d8f'); faiscas(it.x, it.y + 0.4, it.z, '#ffb3c7', 14); tremer = 0.2;
          return;
        }
        if (invencivel > 0) return;
        if (poder.bolha > 0) {
          poder.bolha = 0; it.vivo = false; cena.remove(it.obj); invencivel = 1;
          C.som('certo'); texto('A bolha protegeu-te!', '#7fd4ff');
          return;
        }
        if (AUTO) { tropecar(it, nome, 3); return; }
        atordoado = 0.8; invencivel = 1.2; pipo.v = 0; tremer = 0.35;
        pipo.x -= Math.sin(pipo.psi) * 0.9; pipo.z -= Math.cos(pipo.psi) * 0.9;
        C.som('errado');
        if (navigator.vibrate) navigator.vibrate(90);
        texto(nome, '#ffffff');
      }

      // ----- Fichas dos desafios -----
      function preencherLinha(l) {
        const certo = iFim === Infinity ? desafio.valorCerto() : null;
        if (certo == null) { l.fichas = []; return; }
        const n = nivelBase.id === '1' ? 2 : 3;
        const valores = C.baralhar([certo].concat(desafio.distratores(n - 1)));
        const w = pts[l.i].w;
        if (l.fichas) l.fichas.forEach(f => cena.remove(f.obj));
        l.fichas = valores.map((v, k) => {
          const o = n === 2 ? (k ? 1 : -1) * w / 4 : (k - 1) * w / 3.2;
          const q = mundo.pos(l.i, o);
          const cor = CORES_FICHA[Math.floor(Math.random() * CORES_FICHA.length)];
          const obj = new T.Sprite(guardar(new T.SpriteMaterial({ map: texturaFicha(v, cor), transparent: true, depthWrite: false })));
          obj.position.set(q.x, q.y + 0.75, q.z);
          obj.scale.set(0.01, 0.01, 1);
          cena.add(obj);
          return { valor: v, x: q.x, y: q.y, z: q.z, obj, pop: 0 };
        });
      }
      function refazerLinhas() {
        for (const l of mundo.linhas) if (!l.feita && !l.passada && l.i > pipo.i + 2) { if (l.fichas) l.fichas.forEach(f => cena.remove(f.obj)); l.fichas = null; }
      }
      function atualizarFichas(dt) {
        const r = RAIO * pipo.escala * 0.7 + 0.5;
        for (const l of mundo.linhas) {
          if (l.i > pipo.i + 110) break;
          if (l.feita || l.passada) continue;
          if (!l.fichas) preencherLinha(l);
          if (l.i < pipo.i - 4) { l.passada = true; l.fichas.forEach(f => { f.obj.material.opacity = 0.35; }); continue; }
          for (const f of l.fichas) {
            f.pop = Math.min(1, f.pop + dt * 3);
            const s = 1.15 * (f.pop < 1 ? f.pop * (1 + 0.4 * Math.sin(f.pop * Math.PI)) : 1);
            f.obj.scale.set(s, s, 1);
            if (Math.hypot(f.x - pipo.x, f.z - pipo.z) < r) { apanharFicha(l, f); break; }
          }
        }
      }
      function apanharFicha(l, f) {
        l.feita = true;
        l.fichas.forEach(x => cena.remove(x.obj));
        const res = desafio.apanhar(f.valor) || { tipo: 'certo' };
        if (res.tipo === 'errado' || res.tipo === 'recomecar') {
          C.som('errado'); tremer = 0.3;
          faiscas(f.x, f.y + 0.7, f.z, '#ff5d5d', 12);
          texto(res.texto || 'Essa não!', '#ffb3b3');
          if (navigator.vibrate) navigator.vibrate(80);
          if (res.tipo === 'recomecar') refazerLinhas();
        } else {
          C.som('certo');
          faiscas(f.x, f.y + 0.7, f.z, '#7dffb0', 14);
          texto(res.texto || 'Boa!', '#b8ffd2');
          if (res.tipo === 'completo' || res.tipo === 'fim') C.confetis(50);
          if (res.tipo === 'fim') {
            iFim = Math.min(pts.length - 3, pipo.i + 50);
            porMeta(iFim);
            for (const x of mundo.linhas) if (!x.feita && x.i > pipo.i) { if (x.fichas) x.fichas.forEach(ff => cena.remove(ff.obj)); x.fichas = []; }
          } else refazerLinhas();
        }
      }

      // ----- Atualizar -----
      function atualizar(dt, t) {
        tEstado += dt;
        for (const k in poder) if (poder[k] > 0) poder[k] = Math.max(0, poder[k] - dt);
        atordoado = Math.max(0, atordoado - dt);
        avisoMuro = Math.max(0, avisoMuro - dt);
        invencivel = Math.max(0, invencivel - dt);
        tremer = Math.max(0, tremer - dt);
        const alvoEscala = poder.gigante > 0 ? 1.7 : poder.pequeno > 0 ? 0.6 : 1;
        pipo.escala += (alvoEscala - pipo.escala) * Math.min(1, dt * 6);

        if (apresentar > 0) apresentar = Math.max(0, apresentar - dt);
        if (estado === 'jogar' && espera > 0) {
          espera = Math.max(0, espera - dt);
          viragem = 0; pedidoSalto = 0;
          const n = String(Math.min(3, Math.ceil(espera)));
          if (espera > 0) { if (contagemEl.textContent !== n) contagemEl.textContent = n; }
          else { dica.classList.add('escondida'); texto('Já!', '#ffd23f'); C.som('toque'); }
        } else if (estado === 'jogar') {
          const anda = AUTO || segurar || teclas.ArrowUp || teclas.w || (!AV && teclas[' ']);
          if (AV && !AUTO) {
            if (teclas.ArrowDown || teclas.s) olharDedo = Math.max(-3, olharDedo - dt * 3);
            else if (!segurar) olharDedo *= Math.max(0, 1 - dt * 1.5);
          }
          let alvoV = 0;
          if (anda && (AUTO || atordoado <= 0)) alvoV = p.velocidade * (poder.rapido > 0 ? (AUTO ? 1.25 : 1.55) : 1) * (atordoado > 0 ? 0.7 : 1) * (poder.gigante > 0 ? 0.92 : 1);
          pipo.v += limitar(alvoV - pipo.v, -18 * dt, 11 * dt);
          if (pipo.v < 0.05 && alvoV === 0) pipo.v = 0;

          // virar
          let rodar = -viragem; viragem = 0;
          if (teclas.ArrowLeft || teclas.a) rodar += 2.2 * dt;
          if (teclas.ArrowRight || teclas.d) rodar -= 2.2 * dt;
          pipo.psi += rodar;

          let loc = localizar(pipo.x, pipo.z);
          // ajuda nos níveis fáceis: vira devagarinho para o caminho
          if (p.ajuda && pipo.v > 0.2) {
            const alvo = loc.h + limitar(loc.lat * 0.35, -0.5, 0.5);
            pipo.psi += difAngulo(alvo, pipo.psi) * Math.min(1, p.ajuda * dt);
          }
          pipo.x += Math.sin(pipo.psi) * pipo.v * dt;
          pipo.z += Math.cos(pipo.psi) * pipo.v * dt;
          pipo.passo += pipo.v * dt * 3;

          // vento
          for (const it of mundo.inimigos) {
            if (it.sub === 'vento' && it.vivo && pipo.i >= it.i && pipo.i <= it.i + it.comp) {
              const R = mundo.lado(pipo.i);
              pipo.x += R.x * it.dir * it.forca * dt; pipo.z += R.z * it.dir * it.forca * dt;
            }
          }

          loc = localizar(pipo.x, pipo.z);
          pipo.i = loc.i; pipo.lat = loc.lat;
          const semChao = Math.abs(loc.lat) > loc.w / 2 + 0.05 || (AV && loc.buraco);

          if (AV) {
            // ----- física vertical: saltar, cair dos buracos, aterrar -----
            pedidoSalto = Math.max(0, pedidoSalto - dt);
            if (pedidoSalto > 0 && (noChao || tempoNoAr < 0.14) && pipo.vy <= 0.1 && (AUTO || atordoado <= 0.35)) {
              pedidoSalto = 0; noChao = false; tempoNoAr = 1; pipo.vy = SALTO; saltoDuplo = false;
              somSalto();
            } else if (pedidoSalto > 0 && !noChao && !saltoDuplo && tempoNoAr > 0.06) {
              // segundo toque no ar: duplo salto!
              pedidoSalto = 0; saltoDuplo = true; pipo.vy = SALTO * 0.95;
              somSalto(true);
              faiscas(pipo.x, pipo.y + 0.2, pipo.z, '#ffffff', 12);
              if (!avisouDuplo) { avisouDuplo = true; texto('Duplo salto!', '#ffd23f'); }
            }
            if (noChao) {
              if (semChao) { noChao = false; tempoNoAr = 0; pipo.vy = 0; }
              else {
                pipo.y += (loc.y - pipo.y) * Math.min(1, dt * (AUTO ? 28 : 15));
                if (!mundo.pertoPonte(loc.i, 1) && !mundo.pertoBuraco(loc.i, 2) && Math.abs(loc.lat) < loc.w / 2 - 0.3) ultimoSeguro = loc.i;
              }
            }
            if (!noChao) {
              tempoNoAr += dt;
              const parede = AUTO ? 1 : 0.7;   // mais abaixo do que isto, bateu na parede
              pipo.vy -= GRAV * dt;
              pipo.y += pipo.vy * dt;
              if (!semChao && pipo.vy <= 0 && pipo.y <= loc.y + 0.05 && pipo.y > loc.y - parede) {
                pipo.y = loc.y; pipo.vy = 0; noChao = true; saltoDuplo = false;
                faiscas(pipo.x, pipo.y + 0.05, pipo.z, '#e8dcc0', 6);
              } else if (!semChao && pipo.y <= loc.y - parede) {
                // bateu na parede do outro lado: escorrega para o buraco
                pipo.x -= Math.sin(pipo.psi) * 0.6; pipo.z -= Math.cos(pipo.psi) * 0.6; pipo.v = 0;
                if (pipo.vy > 0) pipo.vy = 0;
              }
              const chao = Math.min(pts[ultimoSeguro].y, loc.y);
              if (pipo.y < chao - 1.4) comecarQueda();
            }
          } else if (semChao) comecarQueda();
          else pipo.y += (loc.y - pipo.y) * Math.min(1, dt * 12);

          function comecarQueda() {
            if (AV && poder.bolha > 0) {
              poder.bolha = 0;
              voltarAoSeguro(ultimoSeguro);
              invencivel = 1;
              if (AUTO) { prepararPartida(1.6); invencivel = 2.6; }
              C.som('certo'); texto('A bolha salvou-te!', '#7fd4ff');
            } else if (poder.bolha > 0) {
              poder.bolha = 0;
              const R = mundo.lado(loc.i);
              const volta = Math.sign(loc.lat) * (loc.w / 2 - 0.5) - loc.lat;
              pipo.x += R.x * volta; pipo.z += R.z * volta;
              pipo.psi = loc.h;
              invencivel = 1;
              C.som('certo'); texto('A bolha salvou-te!', '#7fd4ff');
            } else {
              estado = 'cair'; tEstado = 0;
              if (!AV) pipo.vy = 0;
              queda.y0 = pipo.y; queda.rx = 0; queda.rz = 0;
              if (AV) {
                // a câmara vai para o lado do caminho, para se ver o Pipo a cair lá para baixo
                const R = mundo.lado(pipo.i), lado = pipo.lat >= 0 ? 1 : -1;
                const fx = Math.sin(pipo.psi), fz = Math.cos(pipo.psi);
                queda.cx = pipo.x + R.x * lado * 5.5 - fx * 3.5;
                queda.cz = pipo.z + R.z * lado * 5.5 - fz * 3.5;
                queda.cy = pipo.y + 2.5;
              }
              if (AV) { somQueda(); texto('Aaaah!', '#ffffff'); }
              else C.som('errado');
              if (navigator.vibrate) navigator.vibrate(120);
            }
          }

          // objetos
          const r = RAIO * pipo.escala;
          for (const it of mundo.itens) {
            if (!it.vivo || it.i < pipo.i - 10) continue;
            if (it.i > pipo.i + 30) break;
            let d = Math.hypot(it.x - pipo.x, it.z - pipo.z);
            const altura = pipo.y - it.y;   // >0: o Pipo está acima do objeto
            if (it.tipo === 'muro') {
              const hm = pts[it.i].h, fx = Math.sin(hm), fz = Math.cos(hm);
              const along = (pipo.x - it.x) * fx + (pipo.z - it.z) * fz, folga = 0.3 + r * 0.9;
              if (Math.abs(along) < folga && altura < it.altura) {
                if (poder.gigante > 0) {
                  it.vivo = false; cena.remove(it.obj);
                  C.som('certo'); texto('Pum!', '#ff5d8f'); faiscas(it.x, it.y + 1, it.z, '#d08a45', 20); tremer = 0.3;
                } else if (AUTO) {
                  tropecar(it, 'Duplo salto!', 5);
                } else {
                  // bate no muro e volta um bocadinho para trás
                  // (sem ficar tonto: assim pode saltar logo, mesmo encostado ao muro)
                  const atras = along < 0 ? -folga - 0.02 : folga + 0.02;
                  pipo.x += fx * (atras - along); pipo.z += fz * (atras - along);
                  pipo.v = Math.min(pipo.v, 1.5);
                  if (avisoMuro <= 0) {
                    avisoMuro = 2.5; tremer = 0.2;
                    C.som('errado'); texto('Toca 2 vezes: duplo salto!', '#ffffff');
                  }
                }
              }
              continue;
            }
            if (it.tipo !== 'pedra' && Math.abs(altura + 0.4 - 0.7) > 1.1) d = Infinity;
            if (it.tipo === 'pedra' && altura > 0.55) continue;   // saltou por cima da pedra
            if (it.tipo === 'estrela') {
              if (poder.iman > 0 && d < 4.5) {
                it.x += (pipo.x - it.x) * Math.min(1, dt * 7); it.z += (pipo.z - it.z) * Math.min(1, dt * 7); it.y += (pipo.y - it.y) * Math.min(1, dt * 7);
                it.obj.position.set(it.x, it.y + 0.7, it.z);
              }
              if (d < r + 0.45) { it.vivo = false; cena.remove(it.obj); apanhadas++; C.som('toque'); faiscas(it.x, it.y + 0.7, it.z, '#ffd23f', 5); }
            } else if (it.tipo === 'poder') {
              if (d < r + 0.5) { it.vivo = false; cena.remove(it.obj); apanharPoder(it.poder); }
            } else if (it.tipo === 'pedra' && d < r * 0.8 + it.raio) {
              if (poder.gigante > 0) {
                it.vivo = false; cena.remove(it.obj);
                C.som('certo'); texto('Pum!', '#ff5d8f'); faiscas(it.x, it.y + 0.3, it.z, '#9a9aa8', 16); tremer = 0.25;
              } else if (AUTO) {
                tropecar(it, 'Ai! Uma pedra!', 3);
              } else if (atordoado <= 0 && invencivel <= 0) {
                atordoado = 0.7; pipo.v = 0; tremer = 0.3;
                pipo.x -= Math.sin(pipo.psi) * 0.7; pipo.z -= Math.cos(pipo.psi) * 0.7;
                C.som('errado'); texto('Ai! Uma pedra!', '#ffffff');
              } else {
                // empurra para fora da pedra
                const k = (r * 0.8 + it.raio - d) / Math.max(d, 0.01);
                pipo.x += (pipo.x - it.x) * k; pipo.z += (pipo.z - it.z) * k;
              }
            }
          }

          if (mundo.inimigos.length) atualizarInimigos(dt);
          if (desafio) atualizarFichas(dt);

          if (pipo.i >= iFim + 6) { estado = 'meta'; tEstado = 0; C.confetis(60); }
        } else if (estado === 'cair') {
          // queda livre
          pipo.vy = Math.max(-26, pipo.vy - (AV ? 16 : 22) * dt);
          pipo.y += pipo.vy * dt;
          pipo.v *= Math.max(0, 1 - dt * 1.2);
          pipo.x += Math.sin(pipo.psi) * pipo.v * 0.5 * dt;
          pipo.z += Math.cos(pipo.psi) * pipo.v * 0.5 * dt;
          queda.rx += dt * (AV ? 5.5 : 4); queda.rz += dt * (AV ? 3.1 : 0);
          if (tEstado > (AV ? 2.2 : 1.3)) {
            vidas--; quedas++;
            if (vidas <= 0) {
              estado = 'acabou';
              aoTerminar({ ganhou: false, estrelas: apanhadas, total: mundo.totalEstrelas, quedas });
              return;
            }
            // voltar um pouco atrás, fora das pontes (e dos buracos)
            let i = AV ? Math.min(ultimoSeguro, Math.max(4, pipo.i - 4)) : Math.max(4, pipo.i - 16);
            const i0 = i;
            while (i > 4 && (mundo.pertoPonte(i, 2) || mundo.pertoBuraco(i, 6))) i--;
            if (i <= 4 && i0 > 4) i = i0;
            voltarAoSeguro(i);
            for (const k in poder) poder[k] = 0;
            for (const l of mundo.linhas) if (!l.feita && l.i > i) { l.passada = false; if (l.fichas) l.fichas.forEach(f => cena.remove(f.obj)); l.fichas = null; }
            invencivel = 1.5; viragem = 0;
            estado = 'jogar'; tEstado = 0;
            if (AUTO) { atordoado = 0; prepararPartida(2.6); invencivel = 3.6; return; }
            segurar = false; dedoId = null;
            dica.replaceChildren(el('p', { class: 'cam-dica-mao', 'aria-hidden': 'true', text: '👆' }), el('p', { text: 'Toca e mantém o dedo para continuar.' }));
            dica.classList.remove('escondida');
          }
        } else if (estado === 'meta') {
          pipo.v = Math.max(2.5, pipo.v * 0.98);
          const loc = localizar(pipo.x, pipo.z);
          pipo.psi += difAngulo(loc.h, pipo.psi) * Math.min(1, dt * 3);
          pipo.x += Math.sin(pipo.psi) * pipo.v * dt; pipo.z += Math.cos(pipo.psi) * pipo.v * dt;
          pipo.i = loc.i; pipo.y += (loc.y - pipo.y) * Math.min(1, dt * 12);
          pipo.passo += pipo.v * dt * 3;
          if (tEstado > 1.5) {
            estado = 'acabou';
            aoTerminar({ ganhou: true, estrelas: apanhadas, total: mundo.totalEstrelas, quedas });
            return;
          }
        }

        // efeitos
        for (let k = efeitos.length - 1; k >= 0; k--) {
          const e = efeitos[k];
          e.vida -= dt;
          if (e.tipo === 'texto') { e.obj.position.set(pipo.x, pipo.y + 1.6 + (1.3 - e.vida) * 0.8, pipo.z); e.obj.material.opacity = Math.min(1, e.vida * 2); }
          else { e.v.y -= 9 * dt; e.obj.position.addScaledVector(e.v, dt); }
          if (e.vida <= 0) { cena.remove(e.obj); efeitos.splice(k, 1); }
        }
      }

      function atualizarInimigos(dt) {
        const r = RAIO * pipo.escala * 0.8;
        for (const it of mundo.inimigos) {
          if (!it.vivo || it.sub === 'vento') continue;
          if (it.i > pipo.i + 140 || it.i < pipo.i - 40) { if (it.sub === 'pedregulho' && it.i < pipo.i - 40) { it.vivo = false; cena.remove(it.obj); } continue; }
          const w = pts[it.i].w;
          if (it.sub === 'joaninha') {
            it.fase += dt * it.vel;
            const q = mundo.pos(it.i, Math.sin(it.fase) * it.amp);
            Object.assign(it, q);
          } else if (it.sub === 'pedregulho') {
            if (!it.ativo && it.i - pipo.i < 28) it.ativo = true;
            if (it.ativo) { it.s -= it.vel * dt; it.i = Math.max(0, Math.round(it.s / PASSO)); it.obj.rotation.x -= it.vel * dt / 0.35; }
            Object.assign(it, mundo.pos(it.i, limitar(it.desvio, -(pts[it.i].w / 2 - 0.35), pts[it.i].w / 2 - 0.35)));
          } else if (it.sub === 'passaro') {
            if (!it.ativo && it.i - pipo.i < 20) { it.ativo = true; it.o = -it.dir * (w / 2 + 3); }
            if (!it.ativo) it.o = -it.dir * (w / 2 + 3);
            else { it.o += it.dir * it.vel * dt; if (it.o * it.dir > w / 2 + 4) { it.vivo = false; cena.remove(it.obj); continue; } }
            Object.assign(it, mundo.pos(it.i, it.o));
          }
          if (pipo.y - it.y < (it.sub === 'passaro' ? 1.3 : 0.65) && Math.hypot(it.x - pipo.x, it.z - pipo.z) < r + it.raio) {
            levarToque(it, it.sub === 'joaninha' ? 'Ui, uma joaninha!' : it.sub === 'passaro' ? 'Ui, um pássaro!' : 'Ai, o pedregulho!');
          }
        }
      }

      // ----- Desenhar -----
      const frente = new T.Vector3();
      function desenhar(t, dt) {
        // estrelas e poderes a flutuar
        for (const it of mundo.itens) {
          // só as estrelas e os poderes flutuam (os muros e as pedras ficam no chão;
          // os muros não têm "fase" e a conta dava NaN, o que os tornava invisíveis)
          if (!it.vivo || (it.tipo !== 'estrela' && it.tipo !== 'poder') || it.i < pipo.i - 10 || it.i > pipo.i + 220) continue;
          it.obj.position.y = it.y + (it.tipo === 'poder' ? 0.8 : 0.7) + Math.sin(t * 3 + it.fase) * 0.08;
        }
        for (const it of mundo.inimigos) {
          if (!it.vivo) continue;
          if (it.sub === 'joaninha') it.obj.position.set(it.x, it.y + 0.35, it.z);
          else if (it.sub === 'pedregulho') it.obj.position.set(it.x, it.y + 0.38, it.z);
          else if (it.sub === 'passaro') it.obj.position.set(it.x, it.y + 0.75 + Math.sin(t * 10 + it.fase) * 0.08, it.z);
          else if (it.sub === 'vento') {
            const perto = it.i < pipo.i + 220 && it.i + it.comp > pipo.i - 40;
            it.obj.visible = perto; it.icone.visible = perto;
            if (!perto) continue;
            for (const rk of it.riscos) {
              const j = Math.min(pts.length - 1, it.i + rk.userData.j);
              const w = pts[j].w + 3;
              const f = ((t * it.forca * 0.7 + rk.userData.f) % 1);
              const q = mundo.pos(j, it.dir * (f * w - w / 2));
              rk.position.set(q.x, q.y + 0.4, q.z);
              rk.rotation.y = pts[j].h + Math.PI / 2;
            }
            const meio = Math.min(pts.length - 1, it.i + Math.round(it.comp / 2));
            const q = mundo.pos(meio, -it.dir * (pts[meio].w / 2 + 1));
            it.icone.position.set(q.x, q.y + 0.6, q.z);
          }
        }

        // Pipo
        let rodarPipo = 0;
        const beira = estado === 'jogar' && Math.abs(pipo.lat) > pts[pipo.i].w / 2 - 0.3;
        if (beira) rodarPipo = Math.sin(t * 30) * 0.15;
        pipo3.position.set(pipo.x, pipo.y + RAIO * pipo.escala, pipo.z);
        const noAr = AV && estado === 'jogar' && !noChao;
        pipo3.rotation.set(estado === 'cair' ? queda.rx : noAr ? (saltoDuplo && pipo.vy > 0 ? -(1 - pipo.vy / SALTO) * Math.PI * 2 : limitar(-pipo.vy * 0.05, -0.35, 0.35)) : 0, pipo.psi, estado === 'cair' ? queda.rz : rodarPipo);
        pipo3.scale.setScalar(pipo.escala);
        const passo = Math.sin(pipo.passo) * 0.12;
        pes[0].position.z = 0.05 + passo; pes[1].position.z = 0.05 - passo;
        corpo.position.y = Math.abs(Math.sin(pipo.passo)) * 0.04;
        bolha.visible = poder.bolha > 0;
        const visivel = invencivel <= 0 || Math.floor(t * 12) % 2 === 0;
        pipo3.visible = visivel;
        const locS = AV ? localizar(pipo.x, pipo.z) : null;
        const sobreChao = !AV || (!locS.buraco && Math.abs(locS.lat) < locS.w / 2 + 0.05);
        sombra.visible = estado !== 'cair' && sobreChao;
        const yChao = AV ? locS.y : pts[pipo.i].y;
        sombra.position.set(pipo.x, yChao + 0.02, pipo.z);
        sombra.scale.setScalar(pipo.escala * Math.max(0.4, 1 - Math.max(0, pipo.y - yChao) * 0.25));

        // câmara atrás do Pipo, a rodar com ele
        if (estado !== 'cair') camYaw += difAngulo(pipo.psi, camYaw) * Math.min(1, dt * (AUTO ? 4.5 : 3.2));
        // a correr sozinho: no início (e na meta) a câmara dá a volta para se ver a cara da personagem
        const yawReal = camYaw;
        let volta = 0;   // 0 = atrás da personagem, 1 = à frente
        if (AUTO) {
          const u = estado === 'meta' ? limitar(tEstado / 1.2, 0, 1) : apresentar / apresentacao;
          volta = u * u * (3 - 2 * u);
          camYaw += Math.PI * volta;
        }
        const esc = Math.sqrt(pipo.escala);
        const dist = 7.2 * esc, alt = 4.0 * esc;
        if (estado !== 'cair') {
          if (AV) {
            // a câmara segue as subidas e descidas e o Pipo olha para cima/baixo
            const ia = Math.min(pts.length - 1, pipo.i + 12), ib = Math.max(0, pipo.i - 14);
            const baseY = noChao ? pipo.y : Math.max(pipo.y, Math.min(pts[ultimoSeguro].y, camAlvoY));
            camAlvoY += (baseY - camAlvoY) * Math.min(1, dt * (noChao ? 6 : 2));
            const inclina = limitar(pts[ia].y - pts[pipo.i].y, -5, 5);
            olhar += (inclina * 0.75 + olharDedo - olhar) * Math.min(1, dt * 3);
            const camY = Math.max(camAlvoY + alt - olhar * 0.35, pts[ib].y + 1.5);
            camara.position.set(pipo.x - Math.sin(camYaw) * dist, camY, pipo.z - Math.cos(camYaw) * dist);
            if (tremer > 0) camara.position.x += rnd(-0.12, 0.12);
            frente.set(pipo.x + Math.sin(camYaw) * 5, camAlvoY + 0.4 + olhar, pipo.z + Math.cos(camYaw) * 5);
          } else {
            camara.position.set(pipo.x - Math.sin(camYaw) * dist, pipo.y + alt, pipo.z - Math.cos(camYaw) * dist);
            if (tremer > 0) camara.position.x += rnd(-0.12, 0.12);
            frente.set(pipo.x + Math.sin(camYaw) * 5, pipo.y + 0.4, pipo.z + Math.cos(camYaw) * 5);
          }
          if (volta > 0) {
            // mais perto e mais baixo, à altura da cara
            const cy = pipo.y + 1.1 * esc, d = 3.6 * esc;
            camara.position.x += (pipo.x - Math.sin(camYaw) * d - camara.position.x) * volta;
            camara.position.y += (cy - camara.position.y) * volta;
            camara.position.z += (pipo.z - Math.cos(camYaw) * d - camara.position.z) * volta;
            frente.x += (pipo.x - frente.x) * volta; frente.y += (pipo.y + 0.9 - frente.y) * volta; frente.z += (pipo.z - frente.z) * volta;
          }
          camara.lookAt(frente);
          camYaw = yawReal;
        } else {
          if (AV && queda.cx !== undefined) {
            const k = Math.min(1, dt * 3);
            camara.position.x += (queda.cx - camara.position.x) * k;
            camara.position.z += (queda.cz - camara.position.z) * k;
            queda.cy += (pipo.y + 4 - queda.cy) * Math.min(1, dt * 0.9);
            camara.position.y += (queda.cy - camara.position.y) * k;
          }
          camara.lookAt(pipo.x, pipo.y, pipo.z);
        }
        // nuvens que taparem a câmara (ou o Pipo a cair) ficam escondidas
        const cp = camara.position;
        const sx = pipo.x - cp.x, sy = pipo.y - cp.y, sz = pipo.z - cp.z, s2 = sx * sx + sy * sy + sz * sz || 1;
        for (const n of nuvens) {
          const nx = n.position.x - cp.x, ny = n.position.y - cp.y, nz = n.position.z - cp.z;
          const u = limitar((nx * sx + ny * sy + nz * sz) / s2, 0, 1);
          const dx = nx - sx * u, dy = ny - sy * u, dz = nz - sz * u;
          n.visible = dx * dx + dy * dy + dz * dz > 30;
        }
        if (mundo.ceu) mundo.ceu.position.copy(camara.position);
        if (mundo.lava) { mundo.lava.position.x = camara.position.x; mundo.lava.position.z = camara.position.z; }

        renderer.render(cena, camara);
      }

      // ----- Painel -----
      let hudAntes = '';
      function atualizarHud() {
        const ativos = TIPOS_PODER.filter(k => poder[k] > 0);
        const chave = vidas + '|' + apanhadas + '|' + ativos.map(k => k + Math.ceil(poder[k])).join(',');
        if (chave !== hudAntes) {
          hudAntes = chave;
          vidasEl.textContent = '❤️'.repeat(Math.max(0, vidas)) + '🤍'.repeat(VIDAS - Math.max(0, vidas));
          const frac = mundo.totalEstrelas ? apanhadas / mundo.totalEstrelas : 0;
          enchimentoHud.style.width = (frac * 100) + '%';
          marcasHud.forEach((m, i) => m.classList.toggle('ganha', frac >= LIMIARES[i]));
          numeroHud.textContent = String(apanhadas);
          poderesEl.replaceChildren(...ativos.map(k => el('span', { class: 'cam-poder', style: 'border-color:' + PODERES[k].cor }, [
            el('span', { 'aria-hidden': 'true', text: PODERES[k].icone }), el('b', { text: String(Math.ceil(poder[k])) })
          ])));
        }
        if (!desafio) barraEl.style.left = (limitar(pipo.i / mundo.iFim, 0, 1) * 100) + '%';
      }

      // ----- Ciclo -----
      let pedido = 0, ultimo = 0, vivo = true;
      function ciclo(agora) {
        if (!vivo) return;
        const dt = ultimo ? Math.min(0.05, (agora - ultimo) / 1000) : 0;
        ultimo = agora;
        if (estado !== 'acabou') {
          atualizar(dt, agora / 1000);
          if (!vivo) return;
          desenhar(agora / 1000, dt);
          atualizarHud();
        }
        pedido = requestAnimationFrame(ciclo);
      }
      pedido = requestAnimationFrame(ciclo);

      if (window.__caminho3dTeste) window.__caminho3dTeste({ pipo, mundo, poder, get estado() { return estado; }, get vidas() { return vidas; }, get apanhadas() { return apanhadas; }, get iFim() { return iFim; }, get noChao() { return noChao; }, get espera() { return espera; }, virar(a) { viragem -= a; }, passo(dt, t) { atualizar(dt, t); }, desenhar(dt, t) { desenhar(t, dt); atualizarHud(); }, parar() { cancelAnimationFrame(pedido); vivo = false; }, get ultimoSeguro() { return ultimoSeguro; }, saltar() { pedidoSalto = 0.18; } });

      return function () {
        vivo = false;
        cancelAnimationFrame(pedido);
        window.removeEventListener('resize', redimensionar);
        window.removeEventListener('keydown', teclaBaixo);
        window.removeEventListener('keyup', teclaCima);
        document.removeEventListener('visibilitychange', visibilidade);
        botaoSaltar = null;
        descartaveis.forEach(d => { try { d.dispose(); } catch (e) { /* ok */ } });
        renderer.dispose();
        try { renderer.forceContextLoss(); } catch (e) { /* ok */ }
      };
    }

    return function limparJogo() {
      ativo = false;
      if (limparMundo) { limparMundo(); limparMundo = null; }
      ecra.classList.remove('ecra-caminho');
      if (window.Musica) Musica.estilo('calma');
    };
  }

  window.Caminho3D = { montar, carregarThree, escalaSaltar, CHAVE_TAMANHO_SALTAR };
})();

/* Cenários ricos para o "Descobre as diferenças" (níveis mais difíceis).
 * Cada cenário: fundo SVG (800 x 600) + muitos objetos pequenos (emoji).
 * x, y = centro em % do cenário; t = tamanho em % da largura.
 */
(function () {
  'use strict';

  function svg(c) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600" preserveAspectRatio="none">' + c + '</svg>';
  }
  const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  // lista compacta: 'emoji x y t; emoji x y t; ...'
  const objs = s => s.trim().split(/\s*;\s*/).filter(Boolean).map(l => {
    const [e, x, y, t] = l.split(/\s+/);
    return { e, x: +x, y: +y, t: +t };
  });

  const RICOS = {
    mercado: {
      nome: 'O mercado',
      fundo: svg(
        '<rect width="800" height="600" fill="#fff4e6"/>' +
        rep(8, i => '<path d="M' + i * 100 + ' 0 h100 v60 q-25 22 -50 0 q-25 22 -50 0 Z" fill="' + (i % 2 ? '#fff' : '#ff6b6b') + '"/>') +
        rep(3, i => '<rect x="20" y="' + (150 + i * 150) + '" width="760" height="18" rx="6" fill="#a0522d"/>') +
        rep(3, i => '<rect x="20" y="' + (168 + i * 150) + '" width="760" height="12" fill="#8b4513" opacity="0.5"/>') +
        '<rect x="0" y="575" width="800" height="25" fill="#d9a066"/>'
      ),
      objetos: objs(`🍎 8 20 6; 🍐 17 20 6; 🍊 26 20 6; 🍋 35 20 6; 🍌 45 20 7; 🍇 55 20 6; 🍓 64 20 6; 🍒 73 20 6; 🍑 82 20 6; 🍍 92 19 7;
        🥕 8 45 6; 🥦 17 45 6; 🌽 26 45 6; 🍆 35 45 6; 🥔 45 45 6; 🧅 55 45 6; 🧄 64 45 6; 🥒 73 45 6; 🍅 82 45 6; 🫑 92 45 6;
        🧀 9 70 7; 🥖 20 70 8; 🥚 31 70 5; 🍯 41 70 6; 🥛 51 70 6; 🐟 62 70 7; 🥐 73 70 6; 🍞 84 70 7; 🧃 94 70 5;
        🛒 12 92 8; 🧺 40 92 7; 🐈 70 93 7; ⚖️ 90 92 7`)
    },
    feira: {
      nome: 'A feira popular',
      fundo: svg(
        '<defs><linearGradient id="fr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a0ca3"/><stop offset="1" stop-color="#f72585"/></linearGradient></defs>' +
        '<rect width="800" height="600" fill="url(#fr)"/>' +
        '<circle cx="560" cy="250" r="170" fill="none" stroke="#ffd23f" stroke-width="10"/>' +
        rep(8, i => { const a = i * Math.PI / 4; return '<line x1="560" y1="250" x2="' + (560 + Math.cos(a) * 170).toFixed(0) + '" y2="' + (250 + Math.sin(a) * 170).toFixed(0) + '" stroke="#ffd23f" stroke-width="5"/>'; }) +
        '<path d="M520 600 L560 250 L600 600" stroke="#adb5bd" stroke-width="12" fill="none"/>' +
        '<path d="M60 300 L180 200 L300 300 Z" fill="#ff9f1c"/><rect x="70" y="300" width="220" height="160" fill="#ffd6a5"/>' +
        '<rect x="0" y="500" width="800" height="100" fill="#495057"/>' +
        rep(20, i => '<circle cx="' + (20 + i * 40) + '" cy="40" r="7" fill="' + ['#ffd23f', '#4cc9f0', '#80ffdb'][i % 3] + '"/>') +
        '<path d="M0 40 Q400 80 800 40" stroke="#fff" stroke-width="2" fill="none"/>'
      ),
      objetos: objs(`🎡 70 22 10; 🎠 23 63 13; 🎪 89 64 10; 🎈 8 14 6; 🎈 15 22 5; 🎈 40 12 5; 🍭 36 66 6; 🍦 45 80 6; 🍿 8 88 7;
        🧸 30 88 6; 🎯 49 58 6; 🎟️ 60 90 6; 🤡 79 85 8; 🌭 92 88 6; 🎆 30 15 8; ✨ 50 30 5; 🎁 18 50 5; 🪀 57 75 5; 🐠 39 50 5`)
    },
    aquario: {
      nome: 'O aquário',
      fundo: svg(
        '<rect width="800" height="600" fill="#cfe8ff"/>' +
        '<rect x="30" y="40" width="740" height="520" rx="24" fill="#1c7ed6"/>' +
        '<rect x="30" y="40" width="740" height="60" rx="24" fill="#74c0fc" opacity="0.6"/>' +
        '<path d="M30 470 Q200 430 400 470 T770 460 V560 H30 Z" fill="#f4d58d"/>' +
        rep(7, i => '<path d="M' + (80 + i * 105) + ' 560 c-20 -40 20 -80 0 -130 c-15 -40 10 -70 0 -100" stroke="#2f9e44" stroke-width="12" fill="none" stroke-linecap="round"/>') +
        rep(10, i => '<circle cx="' + (120 + i * 60) + '" cy="' + (140 + (i % 3) * 70) + '" r="' + (4 + i % 3 * 2) + '" fill="none" stroke="#fff" stroke-width="2" opacity="0.6"/>')
      ),
      objetos: objs(`🐠 20 28 7; 🐟 38 22 7; 🐡 58 30 7; 🦈 80 25 11; 🐙 82 75 10; 🦑 62 55 7; 🐢 35 50 9; 🦀 15 86 6; 🦞 50 86 7;
        🐚 30 88 5; 🪸 70 86 7; ⭐ 92 88 5; 🐬 20 52 8; 🦐 45 68 5; 🐳 88 48 8; 🪼 52 18 6; 🏝️ 10 70 6; ⚓ 72 70 6`)
    },
    escola: {
      nome: 'A sala de aula',
      fundo: svg(
        '<rect width="800" height="600" fill="#e6fcf5"/>' +
        '<rect x="180" y="40" width="440" height="200" rx="10" fill="#2b8a3e" stroke="#8d5524" stroke-width="14"/>' +
        '<text x="400" y="150" fill="#fff" font-size="54" font-family="sans-serif" text-anchor="middle">2 + 3 = 5</text>' +
        '<rect x="0" y="420" width="800" height="180" fill="#d9a066"/>' +
        rep(3, i => '<rect x="' + (40 + i * 260) + '" y="360" width="200" height="22" rx="6" fill="#8d5524"/><rect x="' + (55 + i * 260) + '" y="382" width="14" height="110" fill="#6d4c41"/><rect x="' + (210 + i * 260) + '" y="382" width="14" height="110" fill="#6d4c41"/>') +
        '<rect x="660" y="60" width="110" height="140" fill="#fff" stroke="#adb5bd" stroke-width="6"/>'
      ),
      objetos: objs(`🕒 8 12 7; 🌍 90 22 7; 📚 10 54 7; ✏️ 18 56 5; 📏 26 56 5; 🎒 30 85 8; 📕 40 56 5; 🖍️ 48 56 5; ✂️ 56 56 5;
        📐 64 56 5; 🧮 72 55 6; 🍎 82 56 5; 📓 90 56 5; 🧸 62 86 6; 🪴 92 82 8; 🖌️ 12 86 5; 🎨 46 88 6; 💡 50 8 5; 📎 34 56 4`)
    },
    selva: {
      nome: 'A selva',
      fundo: svg(
        '<rect width="800" height="600" fill="#b2f2bb"/>' +
        rep(6, i => '<rect x="' + (40 + i * 140) + '" y="120" width="30" height="480" fill="#8d5524"/>') +
        rep(12, i => '<ellipse cx="' + (i * 75) + '" cy="' + (80 + (i % 2) * 40) + '" rx="90" ry="60" fill="' + (i % 2 ? '#2f9e44' : '#40c057') + '"/>') +
        '<path d="M0 480 Q400 420 800 480 V600 H0 Z" fill="#69db7c"/>' +
        '<path d="M300 600 Q350 520 480 470" stroke="#74c0fc" stroke-width="44" fill="none"/>' +
        rep(5, i => '<path d="M' + (100 + i * 150) + ' 120 q20 120 -10 220" stroke="#2b8a3e" stroke-width="5" fill="none"/>')
      ),
      objetos: objs(`🐒 14 40 8; 🦜 33 22 7; 🐍 52 52 8; 🐯 20 80 11; 🐘 82 76 14; 🦒 66 52 10; 🦋 44 36 5; 🐊 56 92 9; 🐸 38 88 5;
        🍌 72 25 5; 🌺 8 90 6; 🦥 89 36 7; 🐆 32 66 8; 🐜 95 94 4; 🥥 60 15 5; 🦛 10 62 7; 🐞 47 70 4; 🍄 90 92 5`)
    },
    noite: {
      nome: 'A cidade à noite',
      fundo: svg(
        '<rect width="800" height="600" fill="#14213d"/>' +
        rep(40, i => '<circle cx="' + ((i * 97) % 800) + '" cy="' + ((i * 53) % 200) + '" r="2" fill="#fff" opacity="0.7"/>') +
        rep(7, i => '<rect x="' + (i * 115) + '" y="' + (200 + (i % 3) * 40) + '" width="105" height="400" fill="' + ['#3c096c', '#5a189a', '#240046'][i % 3] + '"/>' +
          rep(6, j => '<rect x="' + (i * 115 + 15 + (j % 2) * 45) + '" y="' + (230 + (i % 3) * 40 + Math.floor(j / 2) * 60) + '" width="30" height="30" fill="' + ((i + j) % 3 ? '#ffd43b' : '#495057') + '"/>')) +
        '<rect x="0" y="500" width="800" height="100" fill="#343a40"/>' +
        rep(7, i => '<rect x="' + (20 + i * 120) + '" y="550" width="60" height="8" fill="#fff"/>')
      ),
      objetos: objs(`🌙 88 12 9; ⭐ 10 10 5; ⭐ 40 6 4; 🦉 30 30 6; 🛸 60 14 8; 🦇 72 28 5; 🚕 20 90 9; 🚓 52 92 9; 🚲 82 88 7;
        🐈‍⬛ 92 76 6; 🚦 70 78 6; 🎆 48 26 7; 🏮 8 70 5; 🛰️ 22 14 5; 🐕 38 80 6; 🗑️ 60 80 5; ☂️ 12 82 6`)
    }
  };

  Object.values(RICOS).forEach(c => { c.url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(c.fundo); });
  window.DiferencasCenarios = RICOS;
})();

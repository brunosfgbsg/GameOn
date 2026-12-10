/* Cenários do jogo "Cada coisa no seu lugar".
 * Cada cenário tem um fundo em SVG (800 x 600) e objetos (emoji) com o lugar certo:
 *   x, y = centro em % da largura/altura do cenário; t = tamanho em % da largura.
 * Os níveis são grupos de cenários. "intrusos" são objetos que não pertencem ao cenário.
 */
(function () {
  'use strict';

  function svg(conteudo) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600" preserveAspectRatio="none">' + conteudo + '</svg>';
  }
  const nuvem = (x, y, e) => '<g transform="translate(' + x + ' ' + y + ') scale(' + e + ')" fill="#fff"><circle cx="0" cy="0" r="30"/><circle cx="36" cy="-12" r="38"/><circle cx="76" cy="0" r="28"/><rect x="0" y="0" width="76" height="28" rx="14"/></g>';
  function estrelas(n, semente) {
    let s = '', x = semente;
    const rnd = () => { x = (x * 9301 + 49297) % 233280; return x / 233280; };
    for (let i = 0; i < n; i++) s += '<circle cx="' + (rnd() * 800).toFixed(0) + '" cy="' + (rnd() * 600).toFixed(0) + '" r="' + (1.5 + rnd() * 2.5).toFixed(1) + '" fill="#fff" opacity="' + (0.4 + rnd() * 0.6).toFixed(2) + '"/>';
    return s;
  }
  function arvore(x, y, e) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + e + ')"><rect x="-14" y="0" width="28" height="110" fill="#8d5524"/>' +
      '<circle cx="0" cy="-20" r="62" fill="#2f9e44"/><circle cx="-45" cy="10" r="40" fill="#40c057"/><circle cx="45" cy="10" r="40" fill="#40c057"/></g>';
  }

  const CENARIOS = {
    quarto: {
      nome: 'O quarto',
      fundo: svg(
        '<rect width="800" height="600" fill="#ffe8cc"/>' +
        '<path d="M0 0 H800 V420 H0 Z" fill="#fff3bf"/>' +
        '<g stroke="#ffe066" stroke-width="10">' + [60, 160, 260, 360, 460, 560, 660, 760].map(x => '<line x1="' + x + '" y1="0" x2="' + x + '" y2="420"/>').join('') + '</g>' +
        '<rect x="0" y="420" width="800" height="180" fill="#d9a066"/>' +
        '<g stroke="#b97a3e" stroke-width="4">' + [470, 520, 570].map(y => '<line x1="0" y1="' + y + '" x2="800" y2="' + y + '"/>').join('') + '</g>' +
        '<rect x="0" y="410" width="800" height="14" fill="#fff"/>' +
        // janela
        '<rect x="60" y="70" width="160" height="150" rx="8" fill="#a5d8ff" stroke="#fff" stroke-width="12"/><line x1="140" y1="70" x2="140" y2="220" stroke="#fff" stroke-width="8"/><line x1="60" y1="145" x2="220" y2="145" stroke="#fff" stroke-width="8"/>' +
        '<path d="M45 60 H235 V90 Q140 120 45 90 Z" fill="#ff8787"/>' +
        // prateleira
        '<rect x="580" y="210" width="170" height="14" rx="4" fill="#8d5524"/>' +
        // tapete
        '<ellipse cx="460" cy="520" rx="150" ry="40" fill="#748ffc" opacity="0.8"/>'
      ),
      objetos: [
        { e: '🛏️', x: 28, y: 76, t: 26 },
        { e: '🧸', x: 60, y: 82, t: 10 },
        { e: '🖼️', x: 42, y: 22, t: 12 },
        { e: '⏰', x: 58, y: 20, t: 8 },
        { e: '📚', x: 83, y: 28, t: 10 },
        { e: '🪴', x: 90, y: 74, t: 12 }
      ]
    },
    cozinha: {
      nome: 'A cozinha',
      fundo: svg(
        '<rect width="800" height="600" fill="#e3fafc"/>' +
        '<g stroke="#c5f6fa" stroke-width="4">' + [80, 160, 240, 320].map(y => '<line x1="0" y1="' + y + '" x2="800" y2="' + y + '"/>').join('') +
        [100, 200, 300, 400, 500, 600, 700].map(x => '<line x1="' + x + '" y1="0" x2="' + x + '" y2="390"/>').join('') + '</g>' +
        // bancada
        '<rect x="0" y="390" width="800" height="210" fill="#f08c00"/><rect x="0" y="380" width="800" height="22" fill="#ced4da"/>' +
        '<g fill="#e67700">' + [30, 230, 430, 630].map(x => '<rect x="' + x + '" y="425" width="150" height="150" rx="10"/>').join('') + '</g>' +
        '<g fill="#fff">' + [95, 295, 495, 695].map(x => '<rect x="' + x + '" y="440" width="20" height="8" rx="4"/>').join('') + '</g>' +
        // fogão
        '<rect x="90" y="370" width="150" height="14" rx="4" fill="#495057"/><circle cx="130" cy="376" r="5" fill="#fa5252"/><circle cx="200" cy="376" r="5" fill="#fa5252"/>' +
        // prateleira
        '<rect x="600" y="200" width="160" height="14" rx="4" fill="#8d5524"/>' +
        // relógio de fundo (prego)
        '<circle cx="400" cy="70" r="5" fill="#868e96"/>'
      ),
      objetos: [
        { e: '🍳', x: 21, y: 57, t: 12 },
        { e: '🫖', x: 40, y: 56, t: 10 },
        { e: '🍞', x: 58, y: 58, t: 10 },
        { e: '🥛', x: 75, y: 56, t: 8 },
        { e: '🕰️', x: 50, y: 22, t: 11 },
        { e: '🍯', x: 85, y: 26, t: 9 }
      ]
    },
    jardim: {
      nome: 'O jardim',
      fundo: svg(
        '<rect width="800" height="600" fill="#a5d8ff"/>' + nuvem(260, 90, 1) + nuvem(480, 60, 0.7) +
        '<path d="M0 380 Q400 330 800 380 V600 H0 Z" fill="#69db7c"/>' +
        '<g fill="#fff">' + [0, 60, 120, 180, 240, 300, 360, 420, 480, 540].map(x => '<path d="M' + (x + 10) + ' 430 V375 L' + (x + 30) + ' 355 L' + (x + 50) + ' 375 V430 Z"/>').join('') +
        '<rect x="0" y="385" width="560" height="12"/><rect x="0" y="410" width="560" height="12"/></g>' +
        arvore(160, 160, 1.3) +
        '<path d="M520 600 Q560 500 640 450" stroke="#e9c46a" stroke-width="40" fill="none"/>'
      ),
      objetos: [
        { e: '🐦', x: 15, y: 20, t: 8 },
        { e: '🦋', x: 40, y: 42, t: 8 },
        { e: '🌷', x: 42, y: 84, t: 8 },
        { e: '🐕', x: 25, y: 82, t: 12 },
        { e: '🏡', x: 80, y: 55, t: 26 },
        { e: '☀️', x: 88, y: 12, t: 12 }
      ]
    },
    quinta: {
      nome: 'A quinta',
      fundo: svg(
        '<rect width="800" height="600" fill="#bde0fe"/>' + nuvem(330, 70, 0.9) +
        '<path d="M0 300 Q400 260 800 300 V600 H0 Z" fill="#94d82d"/>' +
        // celeiro
        '<rect x="30" y="170" width="210" height="190" fill="#e03131"/><path d="M15 180 L135 90 L255 180 Z" fill="#a61e4d"/>' +
        '<rect x="90" y="250" width="90" height="110" fill="#fff"/><path d="M90 250 L180 360 M180 250 L90 360" stroke="#e03131" stroke-width="10"/>' +
        // lago
        '<ellipse cx="690" cy="510" rx="110" ry="50" fill="#4dabf7"/><ellipse cx="670" cy="500" rx="60" ry="18" fill="#74c0fc"/>' +
        // cerca
        '<g stroke="#8d5524" stroke-width="8">' + [300, 360, 420, 480, 540].map(x => '<line x1="' + x + '" y1="330" x2="' + x + '" y2="390"/>').join('') +
        '<line x1="290" y1="345" x2="550" y2="345"/><line x1="290" y1="375" x2="550" y2="375"/></g>' +
        '<path d="M300 600 Q330 480 430 420" stroke="#e9c46a" stroke-width="34" fill="none"/>'
      ),
      objetos: [
        { e: '🐄', x: 52, y: 52, t: 15 },
        { e: '🐷', x: 22, y: 82, t: 11 },
        { e: '🐔', x: 72, y: 60, t: 9 },
        { e: '🦆', x: 86, y: 80, t: 9 },
        { e: '🚜', x: 58, y: 88, t: 14 },
        { e: '🌻', x: 94, y: 56, t: 9 }
      ]
    },
    floresta: {
      nome: 'A floresta',
      fundo: svg(
        '<rect width="800" height="600" fill="#d3f9d8"/>' +
        '<path d="M0 380 H800 V600 H0 Z" fill="#8ce99a"/>' +
        arvore(170, 200, 1.6) + arvore(640, 190, 1.5) + arvore(420, 230, 0.9) +
        '<circle cx="170" cy="190" r="18" fill="#5c3a1e"/>' +
        '<rect x="660" y="240" width="110" height="14" rx="6" fill="#8d5524"/>' +
        '<path d="M330 600 Q380 480 440 400" stroke="#d9a066" stroke-width="40" fill="none"/>'
      ),
      objetos: [
        { e: '🦉', x: 21, y: 30, t: 8 },
        { e: '🐿️', x: 89, y: 35, t: 8 },
        { e: '🍄', x: 37, y: 82, t: 8 },
        { e: '🦊', x: 62, y: 76, t: 13 },
        { e: '🐻', x: 85, y: 76, t: 16 },
        { e: '🦔', x: 12, y: 88, t: 9 }
      ]
    },
    praia: {
      nome: 'A praia',
      fundo: svg(
        '<rect width="800" height="600" fill="#a5d8ff"/>' + nuvem(100, 80, 0.8) + '<circle cx="690" cy="90" r="50" fill="#ffd43b"/>' +
        '<rect x="0" y="220" width="800" height="150" fill="#1c7ed6"/>' +
        '<path d="M0 260 q25 -12 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0" stroke="#74c0fc" stroke-width="6" fill="none"/>' +
        '<path d="M0 360 Q400 330 800 370 V600 H0 Z" fill="#ffe8a3"/>' +
        '<path d="M0 360 Q400 330 800 370" stroke="#fff" stroke-width="10" fill="none"/>'
      ),
      objetos: [
        { e: '⛵', x: 28, y: 40, t: 12 },
        { e: '🐬', x: 68, y: 46, t: 10 },
        { e: '⛱️', x: 78, y: 70, t: 18 },
        { e: '🏰', x: 48, y: 72, t: 14 },
        { e: '🦀', x: 18, y: 84, t: 9 },
        { e: '🐚', x: 56, y: 92, t: 7 }
      ]
    },
    mar: {
      nome: 'O fundo do mar',
      claro: true, // fundo escuro: sombras claras
      fundo: svg(
        '<defs><linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4dabf7"/><stop offset="1" stop-color="#1864ab"/></linearGradient></defs>' +
        '<rect width="800" height="600" fill="url(#m)"/>' +
        '<path d="M0 500 Q200 460 400 500 T800 490 V600 H0 Z" fill="#f4d58d"/>' +
        '<path d="M80 600 C50 540 110 500 80 440 C60 400 100 370 90 330" stroke="#2f9e44" stroke-width="16" fill="none" stroke-linecap="round"/>' +
        '<path d="M720 600 C750 540 700 500 735 440" stroke="#2f9e44" stroke-width="16" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="530" cy="505" rx="70" ry="30" fill="#868e96"/>' +
        '<g fill="none" stroke="#fff" stroke-width="3" opacity="0.7"><circle cx="300" cy="200" r="10"/><circle cx="315" cy="160" r="6"/><circle cx="620" cy="300" r="8"/></g>'
      ),
      objetos: [
        { e: '🐠', x: 26, y: 34, t: 10 },
        { e: '🐢', x: 55, y: 40, t: 12 },
        { e: '🦈', x: 80, y: 20, t: 14 },
        { e: '🐡', x: 40, y: 64, t: 9 },
        { e: '🐙', x: 66, y: 76, t: 13 },
        { e: '⚓', x: 20, y: 82, t: 11 }
      ],
      intrusos: ['🐄', '🚗']
    },
    espaco: {
      nome: 'O espaço',
      claro: true,
      fundo: svg(
        '<defs><linearGradient id="e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14213d"/><stop offset="1" stop-color="#3c096c"/></linearGradient></defs>' +
        '<rect width="800" height="600" fill="url(#e)"/>' + estrelas(90, 11) +
        '<path d="M0 600 Q400 500 800 600 Z" fill="#adb5bd"/><circle cx="300" cy="585" r="14" fill="#868e96"/><circle cx="520" cy="575" r="10" fill="#868e96"/>'
      ),
      objetos: [
        { e: '🚀', x: 30, y: 55, t: 16 },
        { e: '🪐', x: 75, y: 25, t: 15 },
        { e: '🌙', x: 14, y: 16, t: 11 },
        { e: '🛸', x: 64, y: 60, t: 12 },
        { e: '🛰️', x: 44, y: 20, t: 10 },
        { e: '🌍', x: 88, y: 70, t: 13 }
      ],
      intrusos: ['🐟', '☂️']
    },
    cidade: {
      nome: 'A cidade',
      fundo: svg(
        '<rect width="800" height="600" fill="#d0ebff"/>' + nuvem(330, 60, 0.7) +
        '<rect x="160" y="110" width="140" height="300" fill="#748ffc"/><rect x="330" y="170" width="120" height="240" fill="#f783ac"/><rect x="480" y="90" width="150" height="320" fill="#ffa94d"/><rect x="650" y="190" width="130" height="220" fill="#63e6be"/>' +
        '<g fill="#fff" opacity="0.85">' +
        [180, 240].map(x => [140, 200, 260, 320].map(y => '<rect x="' + x + '" y="' + y + '" width="36" height="36" rx="4"/>').join('')).join('') +
        [350, 405].map(x => [200, 260, 320].map(y => '<rect x="' + x + '" y="' + y + '" width="28" height="36" rx="4"/>').join('')).join('') +
        [500, 570].map(x => [120, 180, 240, 300].map(y => '<rect x="' + x + '" y="' + y + '" width="40" height="36" rx="4"/>').join('')).join('') +
        [670, 730].map(x => [220, 280, 340].map(y => '<rect x="' + x + '" y="' + y + '" width="32" height="36" rx="4"/>').join('')).join('') + '</g>' +
        '<rect x="0" y="410" width="800" height="60" fill="#ced4da"/>' +
        '<rect x="0" y="470" width="800" height="130" fill="#495057"/>' +
        '<g fill="#fff">' + [20, 140, 260, 380, 500, 620, 740].map(x => '<rect x="' + x + '" y="530" width="60" height="10" rx="5"/>').join('') + '</g>'
      ),
      objetos: [
        { e: '🚗', x: 28, y: 86, t: 12 },
        { e: '🚌', x: 72, y: 84, t: 15 },
        { e: '🚦', x: 52, y: 62, t: 9 },
        { e: '🚲', x: 90, y: 72, t: 9 },
        { e: '🌳', x: 9, y: 58, t: 15 },
        { e: '✈️', x: 62, y: 10, t: 11 }
      ],
      intrusos: ['🐙', '🛏️']
    }
  };

  const NIVEIS = [
    { id: '1', nome: 'Nível 1', icone: '🏠', cor: 'verde', descricao: 'Em casa', cenarios: ['quarto', 'cozinha', 'jardim'], sombra: 0.4 },
    { id: '2', nome: 'Nível 2', icone: '🌳', cor: 'laranja', descricao: 'Na natureza', cenarios: ['quinta', 'floresta', 'praia'], sombra: 0.25 },
    { id: '3', nome: 'Nível 3', icone: '🚀', cor: 'roxo', descricao: 'Aventura (com intrusos!)', cenarios: ['mar', 'espaco', 'cidade'], sombra: 0.2 }
  ];

  Object.values(CENARIOS).forEach(c => { c.url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(c.fundo); });

  window.CenariosDados = { CENARIOS, NIVEIS };
})();

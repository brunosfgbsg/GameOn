/* Desenhos para colorir (contornos em SVG, 800 x 600).
 * Todas as zonas são fechadas para o balde de tinta encher só aquela parte.
 */
(function () {
  'use strict';

  function estrela(cx, cy, r1, r2, pontas) {
    const n = pontas || 5;
    const p = [];
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 === 0 ? r1 : r2;
      const a = -Math.PI / 2 + (i * Math.PI) / n;
      p.push((cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1));
    }
    return '<polygon points="' + p.join(' ') + '"/>';
  }

  function nuvem(x, y, e) {
    const s = e || 1;
    const t = (dx, dy) => (x + dx * s).toFixed(1) + ' ' + (y + dy * s).toFixed(1);
    return '<path d="M' + t(0, 50) + ' Q' + t(-20, 10) + ' ' + t(20, 0) + ' Q' + t(35, -40) + ' ' + t(80, -25) +
      ' Q' + t(115, -55) + ' ' + t(150, -20) + ' Q' + t(190, -20) + ' ' + t(190, 15) + ' Q' + t(205, 50) + ' ' + t(170, 55) + ' Z"/>';
  }

  function sol(cx, cy, r) {
    let s = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      s += '<line x1="' + (cx + (r + 14) * Math.cos(a)).toFixed(1) + '" y1="' + (cy + (r + 14) * Math.sin(a)).toFixed(1) +
        '" x2="' + (cx + (r + 38) * Math.cos(a)).toFixed(1) + '" y2="' + (cy + (r + 38) * Math.sin(a)).toFixed(1) + '"/>';
    }
    return s;
  }

  function petalas(cx, cy, rCentro, rPonta, quantas) {
    let s = '';
    const pt = (r, a) => (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1);
    const g = Math.PI / 180;
    for (let i = 0; i < quantas; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / quantas;
      s += '<path d="M' + pt(rCentro, a - 22 * g) + ' Q' + pt(rPonta * 0.95, a - 30 * g) + ' ' + pt(rPonta, a) +
        ' Q' + pt(rPonta * 0.95, a + 30 * g) + ' ' + pt(rCentro, a + 22 * g) + '"/>';
    }
    return s;
  }

  function coracao(x, y) {
    return '<path d="M' + x + ' ' + (y + 20) + ' Q' + x + ' ' + (y - 20) + ' ' + (x + 30) + ' ' + (y - 20) + ' Q' + (x + 60) + ' ' + (y - 20) + ' ' + (x + 60) + ' ' + (y + 20) +
      ' Q' + (x + 60) + ' ' + (y + 60) + ' ' + x + ' ' + (y + 100) + ' Q' + (x - 60) + ' ' + (y + 60) + ' ' + (x - 60) + ' ' + (y + 20) +
      ' Q' + (x - 60) + ' ' + (y - 20) + ' ' + (x - 30) + ' ' + (y - 20) + ' Q' + x + ' ' + (y - 20) + ' ' + x + ' ' + (y + 20) + ' Z"/>';
  }

  const DESENHOS = [
    {
      id: 'casa', nome: 'Casa',
      svg: sol(110, 100, 45) + nuvem(470, 110) +
        '<path d="M0 470 Q110 450 220 465"/><path d="M480 465 Q640 445 800 470"/>' +
        '<path d="M200 280 L350 165 L500 280 Z"/>' +
        '<path d="M410 211 V150 H450 V242"/>' +
        '<rect x="220" y="280" width="260" height="200"/>' +
        '<path d="M320 480 V385 H380 V480"/><circle cx="368" cy="435" r="5" fill="#222"/>' +
        '<rect x="240" y="320" width="60" height="55"/><path d="M270 320 V375 M240 347 H300"/>' +
        '<rect x="400" y="320" width="60" height="55"/><path d="M430 320 V375 M400 347 H460"/>' +
        '<circle cx="350" cy="235" r="20"/>' +
        '<circle cx="640" cy="300" r="75"/><path d="M620 372 V530 H660 V372"/>' +
        '<path d="M60 560 q10 -30 20 0 q10 -30 20 0 M720 560 q10 -30 20 0 q10 -30 20 0"/>'
    },
    {
      id: 'peixe', nome: 'Peixe',
      svg: '<path d="M0 540 Q200 515 400 545 T800 535"/>' +
        '<ellipse cx="380" cy="300" rx="200" ry="120"/>' +
        '<path d="M560 248 L700 190 L670 300 L700 410 L560 352"/>' +
        '<path d="M330 184 Q390 110 470 193"/>' +
        '<path d="M300 190 Q350 300 300 410"/><path d="M420 183 Q450 300 420 417"/>' +
        '<circle cx="250" cy="270" r="28"/><circle cx="245" cy="268" r="11" fill="#222"/>' +
        '<path d="M185 320 Q200 335 215 325"/>' +
        '<circle cx="150" cy="160" r="20"/><circle cx="120" cy="100" r="14"/><circle cx="160" cy="55" r="10"/>' +
        '<path d="M60 600 Q40 520 80 450 Q100 410 80 380 Q120 420 110 470 Q90 530 100 600"/>' +
        '<path d="M730 600 Q760 520 720 460 Q700 420 730 400 Q765 440 760 480 Q780 540 770 600"/>' +
        estrela(620, 565, 30, 13)
    },
    {
      id: 'flor', nome: 'Flor',
      svg: sol(690, 90, 40) +
        petalas(400, 200, 45, 140, 6) + '<circle cx="400" cy="200" r="45"/>' +
        '<path d="M392 440 Q382 350 392 244"/><path d="M408 440 Q398 350 408 244"/>' +
        '<path d="M387 390 Q320 330 280 370 Q330 420 387 390 Z"/>' +
        '<path d="M403 340 Q470 280 520 320 Q470 370 403 340 Z"/>' +
        '<path d="M275 440 H525 V475 H275 Z"/><path d="M295 475 L320 590 H480 L505 475"/>' +
        '<path d="M100 470 q15 -25 30 0 q15 -25 30 0 q15 -25 30 0 Z"/>' +
        '<circle cx="380" cy="530" r="18"/><circle cx="430" cy="525" r="12"/>'
    },
    {
      id: 'gato', nome: 'Gato',
      svg: '<ellipse cx="400" cy="320" rx="190" ry="160"/>' +
        '<path d="M254 217 L235 85 L335 170"/><path d="M262 195 L250 120 L312 168 Z"/>' +
        '<path d="M546 217 L565 85 L465 170"/><path d="M538 195 L550 120 L488 168 Z"/>' +
        '<ellipse cx="320" cy="290" rx="35" ry="45"/><ellipse cx="320" cy="295" rx="10" ry="24" fill="#222"/>' +
        '<ellipse cx="480" cy="290" rx="35" ry="45"/><ellipse cx="480" cy="295" rx="10" ry="24" fill="#222"/>' +
        '<path d="M380 360 L420 360 L400 385 Z"/>' +
        '<path d="M400 385 Q400 410 370 415 M400 385 Q400 410 430 415"/>' +
        '<path d="M330 375 L180 355 M330 390 L185 400 M470 375 L620 355 M470 390 L615 400"/>' +
        '<path d="M297 455 Q400 505 503 455"/>' +
        '<circle cx="690" cy="520" r="60"/><path d="M640 500 Q690 470 740 510 M635 530 Q690 500 748 535 M660 570 Q700 530 735 470"/>' +
        '<path d="M630 560 Q560 580 520 560"/>' +
        coracao(100, 100)
    },
    {
      id: 'carro', nome: 'Carro',
      svg: sol(700, 90, 40) + nuvem(80, 90, 0.9) +
        '<path d="M100 420 V340 Q110 320 140 320 H250 L320 240 H520 L600 320 H690 Q720 325 720 360 V420 H650 A60 60 0 0 0 530 420 H290 A60 60 0 0 0 170 420 Z"/>' +
        '<path d="M275 315 L330 255 H412 V315 Z"/><path d="M428 315 V255 H512 L562 315 Z"/>' +
        '<circle cx="230" cy="420" r="48"/><circle cx="230" cy="420" r="18"/>' +
        '<circle cx="590" cy="420" r="48"/><circle cx="590" cy="420" r="18"/>' +
        '<circle cx="695" cy="350" r="14"/><rect x="104" y="345" width="22" height="26"/>' +
        '<path d="M440 340 H470"/>' +
        '<path d="M0 480 H800"/><path d="M40 535 H120 M220 535 H300 M400 535 H480 M580 535 H660"/>'
    },
    {
      id: 'borboleta', nome: 'Borboleta',
      svg: '<ellipse cx="400" cy="300" rx="22" ry="115"/><circle cx="400" cy="155" r="30"/>' +
        '<path d="M390 128 Q370 70 345 62"/><circle cx="337" cy="58" r="10"/>' +
        '<path d="M410 128 Q430 70 455 62"/><circle cx="463" cy="58" r="10"/>' +
        '<g id="asa">' +
        '<path d="M380 250 C300 120 130 90 150 220 C160 290 300 300 378 300"/>' +
        '<path d="M378 300 C290 310 170 380 220 460 C270 520 360 430 381 360"/>' +
        '<circle cx="245" cy="205" r="38"/><circle cx="320" cy="250" r="16"/>' +
        '<circle cx="265" cy="410" r="30"/>' +
        '</g>' +
        '<g transform="matrix(-1 0 0 1 800 0)">' +
        '<path d="M380 250 C300 120 130 90 150 220 C160 290 300 300 378 300"/>' +
        '<path d="M378 300 C290 310 170 380 220 460 C270 520 360 430 381 360"/>' +
        '<circle cx="245" cy="205" r="38"/><circle cx="320" cy="250" r="16"/>' +
        '<circle cx="265" cy="410" r="30"/>' +
        '</g>' +
        '<path d="M0 560 Q200 530 400 560 T800 555"/>' +
        petalas(120, 480, 14, 45, 5) + '<circle cx="120" cy="480" r="14"/><path d="M120 525 V555"/>' +
        petalas(680, 480, 14, 45, 5) + '<circle cx="680" cy="480" r="14"/><path d="M680 525 V555"/>'
    },
    {
      id: 'gelado', nome: 'Gelado',
      svg: '<defs><clipPath id="cone"><path d="M300 330 L400 580 L500 330 Z"/></clipPath></defs>' +
        '<path d="M300 330 L400 580 L500 330"/>' +
        '<g clip-path="url(#cone)"><path d="M280 380 L520 620 M280 300 L520 540 M320 260 L560 500 M200 360 L440 600 M520 380 L280 620 M520 300 L280 540 M480 260 L240 500 M600 360 L360 600"/></g>' +
        '<path d="M300 330 Q320 365 340 335 Q360 375 380 335 Q400 370 420 335 Q440 375 460 335 Q480 365 500 330"/>' +
        '<path d="M300 330 Q290 240 400 220 Q510 240 500 330"/>' +
        '<path d="M331 247 Q300 140 400 120 Q500 140 469 247"/>' +
        '<circle cx="400" cy="93" r="27"/><path d="M405 67 Q415 40 440 35"/>' +
        '<path d="M360 170 l10 -8 M430 160 l12 6 M380 280 l-8 -10 M440 290 l10 -8 M350 300 l12 4"/>' +
        coracao(110, 140) +
        estrela(660, 180, 55, 24) + estrela(640, 460, 35, 15) + estrela(140, 460, 35, 15)
    },
    {
      id: 'foguetao', nome: 'Foguetão',
      svg: '<path d="M400 80 Q480 160 470 420 H330 Q320 160 400 80 Z"/>' +
        '<circle cx="400" cy="230" r="42"/><circle cx="400" cy="230" r="28"/>' +
        '<path d="M329 380 H471"/>' +
        '<path d="M331 301 L260 450 L330 420"/><path d="M469 301 L540 450 L470 420"/>' +
        '<path d="M350 420 Q360 500 400 560 Q440 500 450 420"/><path d="M375 420 Q385 480 400 515 Q415 480 425 420"/>' +
        '<circle cx="140" cy="150" r="50"/><ellipse cx="140" cy="150" rx="85" ry="20"/>' +
        '<path d="M650 420 A70 70 0 1 0 720 530 A55 55 0 1 1 650 420 Z"/>' +
        estrela(620, 120, 40, 17) + estrela(160, 430, 30, 13) + estrela(260, 60, 22, 10) + estrela(720, 260, 25, 11)
    },
    {
      id: 'arco-iris', nome: 'Arco-íris',
      svg: '<path d="M100 470 A300 300 0 0 1 700 470 H670 A270 270 0 0 0 130 470 Z"/>' +
        '<path d="M160 470 A240 240 0 0 1 640 470"/><path d="M190 470 A210 210 0 0 1 610 470"/>' +
        '<path d="M220 470 A180 180 0 0 1 580 470 Z"/>' +
        sol(400, 400, 40) +
        nuvem(40, 70, 0.8) + nuvem(600, 60, 0.8) +
        '<path d="M0 470 H800"/>' +
        '<path d="M0 540 Q150 500 300 540 T600 540 T800 520"/>' +
        '<path d="M80 600 q10 -40 20 0 M500 600 q10 -40 20 0 M690 600 q10 -40 20 0"/>'
    }
  ];

  function svgCompleto(d, largura, altura) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="' + (largura || 800) + '" height="' + (altura || 600) + '">' +
      '<g fill="none" stroke="#222" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">' + d.svg + '</g></svg>';
  }

  window.DesenhosPintar = { lista: DESENHOS, svgCompleto };
})();

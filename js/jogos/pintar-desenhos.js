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


  // ----- Página 2 e 3 -----
  function ondas(y, amp, passo) {
    let d = 'M0 ' + y + ' Q' + (passo / 2) + ' ' + (y - amp) + ' ' + passo + ' ' + y;
    for (let x = passo * 2; x <= 800 + passo; x += passo) d += ' T' + x + ' ' + y;
    return '<path d="' + d + '"/>';
  }
  function ameias(x0, x1, y, alt, larg) {
    let d = 'M' + x0 + ' ' + y;
    for (let x = x0; x < x1; x += larg * 2) {
      d += ' V' + (y - alt) + ' H' + Math.min(x + larg, x1) + ' V' + y + ' H' + Math.min(x + larg * 2, x1);
    }
    return '<path d="' + d + '"/>';
  }
  function cobertura(x0, x1, y, desce) {
    let d = 'M' + x0 + ' ' + y + ' V' + (y + desce * 0.5);
    const n = Math.round((x1 - x0) / 40);
    const w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const a = x0 + i * w;
      d += ' Q' + (a + w / 2) + ' ' + (y + desce * 1.6) + ' ' + (a + w) + ' ' + (y + desce * 0.5);
    }
    return '<path d="' + d + ' V' + y + '"/>';
  }
  function tentaculo(a) {
    return '<path d="M' + a + ' 300 C' + (a - 10) + ' 380 ' + (a - 30) + ' 440 ' + (a + 10) + ' 470 C' + (a + 40) + ' 485 ' + (a + 35) + ' 420 ' + (a + 60) + ' 300"/>';
  }
  function floco(x, y, r) {
    return '<path d="M' + (x - r) + ' ' + y + ' H' + (x + r) + ' M' + x + ' ' + (y - r) + ' V' + (y + r) +
      ' M' + (x - r * 0.7) + ' ' + (y - r * 0.7) + ' L' + (x + r * 0.7) + ' ' + (y + r * 0.7) +
      ' M' + (x - r * 0.7) + ' ' + (y + r * 0.7) + ' L' + (x + r * 0.7) + ' ' + (y - r * 0.7) + '"/>';
  }

  DESENHOS.push(
    {
      id: 'barco', nome: 'Barco',
      svg: sol(690, 90, 40) + '<path d="M120 120 q20 -20 40 0 q20 -20 40 0 M230 80 q15 -15 30 0 q15 -15 30 0"/>' +
        ondas(475, 20, 100) +
        '<path d="M220 400 H580 L520 462 H280 Z"/>' +
        '<circle cx="320" cy="430" r="12"/><circle cx="400" cy="430" r="12"/><circle cx="480" cy="430" r="12"/>' +
        '<path d="M398 400 V110 H408 V400"/>' +
        '<path d="M408 125 L580 375 H408"/><path d="M398 160 L250 375 H398"/>' +
        '<path d="M403 110 V90"/><path d="M403 50 L455 70 L403 90 Z"/>' +
        '<ellipse cx="200" cy="540" rx="40" ry="20"/><path d="M238 534 L270 518 L270 562 L238 546"/><circle cx="180" cy="535" r="4" fill="#222"/>'
    },
    {
      id: 'cao', nome: 'Cão',
      svg: '<circle cx="400" cy="300" r="150"/>' +
        '<path d="M270 225 C200 180 150 300 190 400 C220 440 262 400 259 351"/>' +
        '<path d="M530 225 C600 180 650 300 610 400 C580 440 538 400 541 351"/>' +
        '<ellipse cx="455" cy="255" rx="45" ry="40"/>' +
        '<circle cx="345" cy="260" r="16" fill="#222"/><circle cx="455" cy="260" r="16" fill="#222"/>' +
        '<ellipse cx="400" cy="365" rx="80" ry="58"/>' +
        '<ellipse cx="400" cy="335" rx="25" ry="17" fill="#222"/>' +
        '<path d="M400 352 V378 M400 378 Q380 398 360 383 M400 378 Q420 398 440 383"/>' +
        '<path d="M298 410 Q400 470 502 410"/>' +
        '<circle cx="660" cy="510" r="50"/><path d="M612 495 Q660 530 708 495"/>' +
        coracao(120, 470)
    },
    {
      id: 'coelho', nome: 'Coelho',
      svg: '<circle cx="400" cy="340" r="120"/>' +
        '<path d="M331 242 C280 100 300 40 330 40 C370 40 380 120 369 224"/><path d="M340 205 C315 125 322 80 333 80 C352 80 357 140 354 210 Z"/>' +
        '<path d="M469 242 C520 100 500 40 470 40 C430 40 420 120 431 224"/><path d="M460 205 C485 125 478 80 467 80 C448 80 443 140 446 210 Z"/>' +
        '<circle cx="355" cy="320" r="13" fill="#222"/><circle cx="445" cy="320" r="13" fill="#222"/>' +
        '<path d="M385 362 H415 L400 378 Z"/><path d="M400 378 Q390 400 375 395 M400 378 Q410 400 425 395"/>' +
        '<circle cx="325" cy="380" r="18"/><circle cx="475" cy="380" r="18"/>' +
        '<path d="M610 560 L650 390 Q680 385 700 410 Z"/><path d="M640 450 l18 6 M628 500 l18 6"/>' +
        '<path d="M665 388 Q650 340 670 320 M680 393 Q692 345 722 338 M692 402 Q722 375 748 384"/>' +
        '<path d="M0 560 Q200 535 400 560 T800 560"/>'
    },
    {
      id: 'macieira', nome: 'Macieira',
      svg: '<path d="M0 520 Q400 490 800 520"/>' +
        '<path d="M250 340 Q180 300 220 240 Q200 160 290 150 Q330 80 410 110 Q490 70 540 140 Q620 160 590 240 Q630 310 550 340 Z"/>' +
        '<path d="M360 340 V530 H440 V340"/>' +
        '<circle cx="300" cy="230" r="22"/><circle cx="385" cy="180" r="22"/><circle cx="475" cy="215" r="22"/>' +
        '<circle cx="525" cy="290" r="22"/><circle cx="320" cy="295" r="22"/><circle cx="420" cy="270" r="22"/>' +
        '<path d="M560 520 H700 L685 590 H575 Z"/><path d="M570 550 H690"/>' +
        '<circle cx="200" cy="550" r="22"/><path d="M200 528 l4 -14"/>' + sol(90, 80, 35)
    },
    {
      id: 'castelo', nome: 'Castelo',
      svg: '<path d="M0 520 H800"/>' +
        '<rect x="250" y="280" width="300" height="240"/>' + ameias(250, 550, 280, 28, 30) +
        '<rect x="170" y="200" width="80" height="320"/><path d="M160 200 L210 110 L260 200 Z"/>' +
        '<rect x="550" y="200" width="80" height="320"/><path d="M540 200 L590 110 L640 200 Z"/>' +
        '<path d="M210 110 V90 M210 50 L245 62 L210 74 Z M210 74 V90"/>' +
        '<path d="M590 110 V90 M590 50 L625 62 L590 74 Z M590 74 V90"/>' +
        '<path d="M360 520 V440 A40 40 0 0 1 440 440 V520"/>' +
        '<path d="M195 300 V270 A15 15 0 0 1 225 270 V300 Z"/><path d="M575 300 V270 A15 15 0 0 1 605 270 V300 Z"/>' +
        '<circle cx="400" cy="350" r="25"/>' + nuvem(20, 70, 0.7) + nuvem(640, 80, 0.7)
    },
    {
      id: 'dinossauro', nome: 'Dinossauro',
      svg: sol(700, 90, 40) +
        '<path d="M0 530 L90 380 H150 L240 530"/><path d="M90 380 Q120 345 150 380"/>' +
        '<path d="M0 530 H800"/>' +
        '<ellipse cx="420" cy="380" rx="150" ry="90"/>' +
        '<path d="M297 328 Q240 250 250 160 Q255 110 300 110 Q350 110 340 160 Q330 200 345 302"/>' +
        '<circle cx="300" cy="140" r="7" fill="#222"/><path d="M262 165 Q275 175 290 170"/>' +
        '<path d="M565 357 Q680 360 790 440 Q680 420 568 396"/>' +
        '<path d="M330 452 V530 H370 V465"/><path d="M470 465 V530 H510 V452"/>' +
        '<circle cx="400" cy="350" r="20"/><circle cx="470" cy="395" r="15"/><circle cx="360" cy="405" r="14"/>'
    },
    {
      id: 'tartaruga', nome: 'Tartaruga',
      svg: '<defs><clipPath id="carapaca"><path d="M220 400 Q220 220 400 220 Q580 220 580 400 Z"/></clipPath></defs>' +
        '<path d="M220 400 Q220 220 400 220 Q580 220 580 400 Z"/>' +
        '<g clip-path="url(#carapaca)"><polygon points="360,280 440,280 470,330 440,380 360,380 330,330"/>' +
        '<path d="M360 280 L320 200 M440 280 L480 200 M470 330 L600 330 M330 330 L200 330 M440 380 L470 420 M360 380 L330 420"/></g>' +
        '<path d="M200 400 H600 V425 H200 Z"/>' +
        '<path d="M600 405 Q640 360 690 370 Q730 385 720 420 Q700 440 600 425"/>' +
        '<circle cx="680" cy="390" r="7" fill="#222"/><path d="M690 410 Q700 418 712 410"/>' +
        '<path d="M250 425 V470 H300 V425"/><path d="M500 425 V470 H550 V425"/>' +
        '<path d="M200 408 L165 416 L200 420"/>' +
        '<path d="M0 470 H800"/>' +
        petalas(110, 540, 14, 42, 5) + '<circle cx="110" cy="540" r="14"/>' +
        petalas(690, 540, 14, 42, 5) + '<circle cx="690" cy="540" r="14"/>' + sol(100, 100, 40)
    },
    {
      id: 'baloes', nome: 'Balões',
      svg: '<ellipse cx="280" cy="200" rx="62" ry="85"/><ellipse cx="420" cy="160" rx="62" ry="85"/><ellipse cx="560" cy="210" rx="62" ry="85"/>' +
        '<path d="M245 160 Q248 140 262 132 M385 120 Q388 100 402 92 M525 170 Q528 150 542 142"/>' +
        '<path d="M270 298 L290 298 L280 285 Z"/><path d="M410 258 L430 258 L420 245 Z"/><path d="M550 308 L570 308 L560 295 Z"/>' +
        '<path d="M280 298 Q300 380 420 460 M420 258 Q400 360 420 460 M560 308 Q520 400 420 460"/>' +
        '<rect x="350" y="460" width="140" height="22"/><rect x="362" y="482" width="116" height="90"/>' +
        '<path d="M410 460 V572 M430 460 V572"/>' +
        estrela(120, 120, 30, 13) + estrela(700, 90, 30, 13) + estrela(120, 420, 25, 11) + estrela(690, 440, 25, 11)
    },
    {
      id: 'bolo', nome: 'Bolo',
      svg: '<rect x="180" y="505" width="440" height="22" rx="11"/>' +
        '<rect x="230" y="390" width="340" height="115"/>' + cobertura(230, 570, 390, 30) +
        '<rect x="290" y="290" width="220" height="100"/>' + cobertura(290, 510, 290, 24) +
        '<rect x="330" y="220" width="20" height="70"/><rect x="390" y="220" width="20" height="70"/><rect x="450" y="220" width="20" height="70"/>' +
        '<path d="M340 212 Q325 192 340 168 Q355 192 340 212 Z M400 212 Q385 192 400 168 Q415 192 400 212 Z M460 212 Q445 192 460 168 Q475 192 460 212 Z"/>' +
        '<circle cx="280" cy="470" r="10"/><circle cx="340" cy="475" r="10"/><circle cx="400" cy="470" r="10"/><circle cx="460" cy="475" r="10"/><circle cx="520" cy="470" r="10"/>' +
        estrela(120, 150, 35, 15) + estrela(680, 150, 35, 15) + coracao(110, 330) + coracao(690, 330)
    },
    {
      id: 'comboio', nome: 'Comboio',
      svg: '<path d="M0 505 H800"/><path d="M30 520 v15 M110 520 v15 M190 520 v15 M270 520 v15 M350 520 v15 M430 520 v15 M510 520 v15 M590 520 v15 M670 520 v15 M750 520 v15"/>' +
        '<rect x="470" y="330" width="200" height="110"/><rect x="560" y="240" width="110" height="90"/><rect x="585" y="260" width="60" height="50"/>' +
        '<path d="M500 330 V270 H540 V330"/><path d="M490 270 H550 V255 H490 Z"/>' +
        '<path d="M670 390 L710 440 H670"/>' +
        '<circle cx="510" cy="470" r="30"/><circle cx="620" cy="470" r="30"/>' +
        '<rect x="260" y="350" width="180" height="90"/><circle cx="300" cy="470" r="30"/><circle cx="400" cy="470" r="30"/><path d="M440 420 H470"/>' +
        '<rect x="40" y="350" width="180" height="90"/><circle cx="80" cy="470" r="30"/><circle cx="180" cy="470" r="30"/><path d="M220 420 H260"/>' +
        '<circle cx="315" cy="395" r="20"/><circle cx="385" cy="395" r="20"/><rect x="80" y="370" width="100" height="50"/>' +
        '<circle cx="530" cy="225" r="18"/><circle cx="565" cy="180" r="24"/><circle cx="610" cy="125" r="30"/>'
    },
    {
      id: 'coruja', nome: 'Coruja',
      svg: '<path d="M690 70 A60 60 0 1 0 740 160 A48 48 0 1 1 690 70 Z"/>' + estrela(120, 90, 25, 11) + estrela(220, 50, 18, 8) + estrela(600, 60, 18, 8) +
        '<ellipse cx="400" cy="320" rx="140" ry="170"/>' +
        '<path d="M301 200 L280 120 L341 166"/><path d="M499 200 L520 120 L459 166"/>' +
        '<circle cx="345" cy="270" r="45"/><circle cx="455" cy="270" r="45"/>' +
        '<circle cx="345" cy="270" r="15" fill="#222"/><circle cx="455" cy="270" r="15" fill="#222"/>' +
        '<path d="M385 320 L415 320 L400 350 Z"/>' +
        '<ellipse cx="400" cy="410" rx="80" ry="65"/>' +
        '<path d="M360 400 q10 10 20 0 q10 10 20 0 q10 10 20 0 q10 10 20 0 M370 435 q10 10 20 0 q10 10 20 0 q10 10 20 0"/>' +
        '<path d="M264 280 Q190 380 321 460"/><path d="M536 280 Q610 380 479 460"/>' +
        '<path d="M0 510 Q400 480 800 520"/><path d="M0 545 Q400 515 800 555"/>' +
        '<path d="M370 489 v14 M385 490 v14 M415 490 v14 M430 489 v14"/>'
    },
    {
      id: 'joaninha', nome: 'Joaninha',
      svg: '<path d="M100 500 Q150 200 500 150 Q700 150 720 200 Q650 500 300 540 Q180 550 100 500 Z"/>' +
        '<path d="M130 492 Q220 450 320 390 M200 455 Q190 400 210 360 M260 420 Q300 470 330 480"/>' +
        '<circle cx="450" cy="330" r="100"/>' +
        '<path d="M400 243.4 A50 50 0 0 1 500 243.4"/>' +
        '<path d="M450 230 V430"/>' +
        '<circle cx="400" cy="300" r="18"/><circle cx="410" cy="372" r="15"/><circle cx="500" cy="300" r="18"/><circle cx="490" cy="372" r="15"/>' +
        '<circle cx="430" cy="218" r="7"/><circle cx="470" cy="218" r="7"/>' +
        '<path d="M432 196 Q420 160 400 150 M468 196 Q480 160 500 150"/><circle cx="395" cy="146" r="8"/><circle cx="505" cy="146" r="8"/>' +
        sol(100, 90, 40)
    },
    {
      id: 'robo', nome: 'Robô',
      svg: '<rect x="300" y="100" width="200" height="140" rx="20"/><path d="M400 100 V62"/><circle cx="400" cy="50" r="12"/>' +
        '<circle cx="350" cy="160" r="22"/><circle cx="450" cy="160" r="22"/>' +
        '<rect x="345" y="195" width="110" height="25"/><path d="M372 195 V220 M400 195 V220 M428 195 V220"/>' +
        '<rect x="375" y="240" width="50" height="25"/>' +
        '<rect x="270" y="265" width="260" height="190" rx="15"/>' +
        '<rect x="320" y="290" width="160" height="100" rx="10"/><circle cx="365" cy="340" r="25"/><path d="M410 315 H460 M410 340 H460 M410 365 H460"/>' +
        '<circle cx="350" cy="425" r="12"/><circle cx="400" cy="425" r="12"/><circle cx="450" cy="425" r="12"/>' +
        '<path d="M270 290 H220 V420 H250 V320 H270"/><circle cx="235" cy="440" r="20"/>' +
        '<path d="M530 290 H580 V420 H550 V320 H530"/><circle cx="565" cy="440" r="20"/>' +
        '<path d="M310 455 V535 H360 V455"/><path d="M440 455 V535 H490 V455"/>' +
        '<rect x="295" y="535" width="80" height="25" rx="8"/><rect x="425" y="535" width="80" height="25" rx="8"/>' +
        estrela(120, 140, 35, 15) + estrela(680, 140, 35, 15) + estrela(130, 450, 25, 11) + estrela(670, 450, 25, 11)
    },
    {
      id: 'baleia', nome: 'Baleia',
      svg: '<defs><clipPath id="baleia"><path d="M150 330 Q150 200 350 200 Q520 200 600 320 Q640 270 690 230 Q700 290 660 330 Q700 360 720 410 Q660 400 620 360 Q560 440 350 440 Q150 440 150 330 Z"/></clipPath></defs>' +
        '<path d="M150 330 Q150 200 350 200 Q520 200 600 320 Q640 270 690 230 Q700 290 660 330 Q700 360 720 410 Q660 400 620 360 Q560 440 350 440 Q150 440 150 330 Z"/>' +
        '<g clip-path="url(#baleia)"><path d="M100 360 Q350 420 650 340"/><path d="M220 385 l10 30 M290 395 l5 35 M360 398 v35 M430 393 l-5 35 M500 382 l-10 32"/></g>' +
        '<circle cx="250" cy="300" r="10" fill="#222"/><path d="M175 345 Q200 362 228 352"/>' +
        '<path d="M330 200 V150 M330 150 Q300 110 275 120 M330 150 Q360 110 385 120"/>' +
        '<circle cx="270" cy="95" r="9"/><circle cx="395" cy="95" r="9"/><circle cx="330" cy="80" r="9"/>' +
        ondas(490, 18, 100) + '<circle cx="120" cy="550" r="14"/><circle cx="660" cy="545" r="18"/><circle cx="700" cy="575" r="10"/>' +
        sol(690, 90, 38)
    },
    {
      id: 'cogumelos', nome: 'Cogumelos',
      svg: '<path d="M0 520 Q150 505 295 510"/><path d="M505 510 Q650 505 800 520"/>' +
        '<path d="M180 300 Q200 120 400 110 Q600 120 620 300 Z"/>' +
        '<path d="M300 300 Q285 420 295 510 H505 Q515 420 500 300"/>' +
        '<path d="M365 510 V440 A35 35 0 0 1 435 440 V510"/><circle cx="423" cy="478" r="5" fill="#222"/>' +
        '<circle cx="338" cy="370" r="22"/><circle cx="462" cy="370" r="22"/>' +
        '<circle cx="270" cy="230" r="30"/><circle cx="400" cy="170" r="28"/><circle cx="530" cy="230" r="30"/><circle cx="400" cy="255" r="22"/>' +
        '<path d="M600 450 Q630 380 690 380 Q750 380 780 450 Z"/><path d="M670 450 V512 M710 450 V514"/>' +
        '<circle cx="690" cy="415" r="12"/>' +
        '<path d="M60 560 q10 -30 20 0 q10 -30 20 0 M500 570 q10 -30 20 0 q10 -30 20 0"/>' + sol(90, 90, 38)
    },
    {
      id: 'aviao', nome: 'Avião',
      svg: nuvem(60, 420, 0.9) + nuvem(560, 460, 0.8) + sol(690, 90, 40) +
        '<path d="M120 300 Q120 260 180 260 H600 Q700 260 720 300 Q700 340 600 340 H180 Q120 340 120 300 Z"/>' +
        '<path d="M620 274 Q680 278 700 300 H630 Z"/>' +
        '<circle cx="260" cy="295" r="12"/><circle cx="320" cy="295" r="12"/><circle cx="380" cy="295" r="12"/><circle cx="440" cy="295" r="12"/><circle cx="500" cy="295" r="12"/><circle cx="560" cy="295" r="12"/>' +
        '<path d="M330 340 L260 470 H330 L430 340"/>' +
        '<path d="M360 260 L320 160 H370 L440 260"/>' +
        '<path d="M180 260 L130 160 H180 L240 260"/>'
    },
    {
      id: 'polvo', nome: 'Polvo',
      svg: '<path d="M250 300 Q250 120 400 120 Q550 120 550 300 Z"/>' +
        tentaculo(250) + tentaculo(310) + tentaculo(370) + tentaculo(430) + tentaculo(490) +
        '<circle cx="340" cy="230" r="28"/><circle cx="460" cy="230" r="28"/>' +
        '<circle cx="340" cy="232" r="11" fill="#222"/><circle cx="460" cy="232" r="11" fill="#222"/>' +
        '<path d="M370 270 Q400 292 430 270"/>' +
        '<circle cx="300" cy="175" r="12"/><circle cx="500" cy="185" r="14"/><circle cx="400" cy="150" r="10"/>' +
        '<circle cx="610" cy="140" r="18"/><circle cx="640" cy="90" r="12"/><circle cx="170" cy="120" r="14"/>' +
        '<path d="M0 545 Q200 520 400 550 T800 540"/>' +
        '<path d="M60 600 Q40 520 80 450 Q100 410 80 380 Q120 420 110 470 Q90 530 100 600"/>' + estrela(680, 565, 28, 12)
    },
    {
      id: 'pinguim', nome: 'Pinguim',
      svg: '<ellipse cx="400" cy="320" rx="130" ry="190"/><ellipse cx="400" cy="370" rx="85" ry="130"/>' +
        '<circle cx="360" cy="200" r="10" fill="#222"/><circle cx="440" cy="200" r="10" fill="#222"/>' +
        '<path d="M380 222 L420 222 L400 248 Z"/>' +
        '<path d="M277 260 Q190 360 294 430"/><path d="M523 260 Q610 360 506 430"/>' +
        '<path d="M340 489 Q300 540 350 540 Q390 540 380 508"/><path d="M460 489 Q500 540 450 540 Q410 540 420 508"/>' +
        '<path d="M0 540 H800"/><path d="M600 540 L640 420 L700 440 L760 380 L800 420"/>' +
        floco(110, 110, 22) + floco(200, 260, 16) + floco(650, 120, 22) + floco(720, 280, 16) + floco(100, 420, 18)
    }
  );

  function svgCompleto(d, largura, altura) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="' + (largura || 800) + '" height="' + (altura || 600) + '">' +
      '<g fill="none" stroke="#222" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">' + d.svg + '</g></svg>';
  }

  window.DesenhosPintar = { lista: DESENHOS, svgCompleto };
})();

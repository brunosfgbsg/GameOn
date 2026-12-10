/* Jogo: Pintura guiada. Os mesmos desenhos do Colorir, com um exemplo já pintado ao lado.
 * Cada sugestão é uma lista de pontos [x, y, cor] (coordenadas 800 x 600): o balde enche a zona desse ponto.
 */
(function () {
  'use strict';

  const R = '#e63946', O = '#ff8c1a', Y = '#ffd60a', BE = '#ffe8a3', LG = '#8ac926', G = '#2a9d4b', T = '#2ec4b6',
    LB = '#4cc9f0', B = '#3a5bd9', LI = '#c8a2ff', P = '#8e44ad', PK = '#ff70a6', DR = '#9d0208', SK = '#f6c9a0',
    BR = '#8b5a2b', GR = '#9e9e9e', K = '#222222';

  // pétalas de petalas(cx, cy, rCentro, rPonta, n): um ponto no meio de cada pétala
  function petalas(cx, cy, r, n, cor) {
    const l = [];
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      l.push([cx + r * Math.cos(a), cy + r * Math.sin(a), cor]);
    }
    return l;
  }
  // muitos pontos dentro de uma zona (para zonas com muitas partes, como o cone do gelado)
  function grade(x0, y0, x1, y1, passo, cor, dentro) {
    const l = [];
    for (let y = y0; y <= y1; y += passo) for (let x = x0; x <= x1; x += passo) if (dentro(x, y)) l.push([x, y, cor]);
    return l;
  }
  const espelho = l => l.map(([x, y, c]) => [800 - x, y, c]);

  const SUGESTOES = {
    casa: [[300, 60, LB], [110, 100, Y], [100, 540, LG], [640, 420, BR], [640, 510, BR], [640, 300, G], [260, 265, R],
      [350, 235, LB], [430, 170, DR], [260, 440, BE], [350, 430, BR],
      [255, 333, LB], [285, 333, LB], [255, 362, LB], [285, 362, LB], [415, 333, LB], [445, 333, LB], [415, 362, LB], [445, 362, LB]],
    peixe: [[400, 60, LB], [220, 330, O], [360, 300, '#ffffff'], [500, 300, O], [650, 300, O], [390, 165, O],
      [70, 540, G], [750, 560, G], [92, 450, G], [738, 470, G], [400, 585, BE], [620, 565, Y]],
    flor: [[100, 300, LB], [690, 90, Y], [400, 200, Y],
      [400, 105, PK], [482, 152, PK], [482, 248, PK], [318, 248, PK], [318, 152, PK], [375, 292, PK], [425, 292, PK],
      [400, 300, G], [400, 265, G], [400, 420, G], [330, 370, LG], [465, 320, LG], [300, 457, DR], [400, 560, O], [380, 530, Y], [430, 525, Y], [115, 463, LG]],
    gato: [[60, 300, LI], [100, 140, R], [300, 400, O], [243, 110, O], [270, 165, PK], [557, 110, O], [530, 165, PK],
      [320, 260, LG], [480, 260, LG], [400, 368, PK], [340, 468, R], [460, 468, R],
      [690, 480, B], [680, 505, B], [705, 500, B], [730, 500, B], [650, 505, B], [670, 525, B], [715, 525, B], [700, 560, B]],
    carro: [[400, 100, LB], [700, 90, Y], [150, 380, R], [330, 290, LB], [480, 290, LB], [230, 390, K], [590, 390, K],
      [230, 420, GR], [590, 420, GR], [695, 350, Y], [115, 358, O], [400, 540, GR]],
    borboleta: [[60, 300, LB], [400, 590, LG], [400, 300, BR], [400, 155, BR], [337, 58, PK], [463, 58, PK],
      [190, 200, O], [330, 360, P], [245, 205, Y], [320, 250, Y], [265, 410, Y]]
      .concat(espelho([[190, 200, O], [330, 360, P], [245, 205, Y], [320, 250, Y], [265, 410, Y]]))
      .concat(petalas(120, 480, 30, 5, PK), [[120, 480, Y]], petalas(680, 480, 30, 5, PK), [[680, 480, Y]]),
    gelado: [[60, 400, BE], [110, 170, R], [660, 180, Y], [640, 460, Y], [140, 460, Y], [400, 280, PK], [400, 180, LB], [400, 93, R]]
      .concat(grade(300, 345, 500, 570, 8, O, (x, y) => Math.abs(x - 400) < (580 - y) * 0.4 - 4)),
    foguetao: [[60, 300, B], [620, 120, Y], [160, 430, Y], [260, 60, Y], [720, 260, Y],
      [140, 150, Y], [140, 112, O], [140, 188, O], [72, 150, Y], [208, 150, Y], [600, 500, Y],
      [400, 320, '#ffffff'], [400, 195, R], [400, 230, LB], [400, 400, R], [305, 400, R], [495, 400, R],
      [360, 440, O], [440, 440, O], [400, 535, O], [400, 450, Y]],
    'arco-iris': [[400, 60, LB], [400, 185, R], [400, 215, O], [400, 245, Y], [400, 275, G], [300, 440, LB], [400, 400, Y],
      [400, 500, LG], [400, 585, G]],
    barco: [[600, 200, LB], [100, 300, LB], [690, 90, Y], [400, 560, B], [190, 540, O], [260, 420, R], [320, 430, Y], [400, 430, Y], [480, 430, Y],
      [403, 300, BR], [450, 330, '#ffffff'], [360, 330, BE], [420, 70, R]],
    cao: [[60, 300, LG], [330, 200, BE], [200, 320, BR], [600, 320, BR], [490, 245, BR], [340, 385, '#ffffff'], [400, 445, R],
      [120, 510, R], [660, 480, Y], [660, 540, B]],
    coelho: [[100, 100, LB], [400, 590, G], [335, 150, PK], [465, 150, PK], [325, 380, PK], [475, 380, PK], [400, 368, PK], [650, 470, O]],
    macieira: [[400, 40, LB], [90, 80, Y], [100, 560, G], [270, 320, LG], [300, 230, R], [385, 180, R], [475, 215, R], [525, 290, R],
      [320, 295, R], [420, 270, R], [400, 430, BR], [400, 525, BR], [630, 535, BR], [630, 570, BR], [200, 550, R]],
    castelo: [[400, 40, LB], [400, 560, G], [300, 400, GR], [265, 266, GR], [325, 266, GR], [385, 266, GR], [445, 266, GR], [505, 266, GR],
      [210, 400, BE], [590, 400, BE], [210, 285, LB], [590, 285, LB], [210, 170, R], [590, 170, R], [222, 62, Y], [602, 62, Y],
      [400, 480, BR], [400, 350, LB]],
    dinossauro: [[400, 40, LB], [700, 90, Y], [120, 470, BR], [120, 370, R], [400, 570, LG], [300, 200, G], [500, 350, G], [620, 378, G],
      [350, 500, G], [490, 500, G], [420, 500, LB], [400, 350, Y], [470, 395, Y], [360, 405, Y]],
    tartaruga: [[400, 40, LB], [100, 100, Y], [400, 540, LG], [400, 330, LG], [400, 240, G], [280, 300, G], [520, 300, G], [270, 380, G],
      [530, 380, G], [400, 392, G], [400, 412, BR], [650, 400, LG], [275, 448, LG], [525, 448, LG], [400, 450, LB], [182, 416, LG]]
      .concat(petalas(110, 540, 28, 5, PK), [[110, 540, Y]], petalas(690, 540, 28, 5, PK), [[690, 540, Y]]),
    baloes: [[60, 300, LB], [280, 220, R], [420, 190, Y], [560, 240, B], [280, 293, R], [420, 253, Y], [560, 303, B],
      [380, 471, P], [460, 471, P], [420, 471, Y], [385, 525, PK], [455, 525, PK], [420, 525, Y],
      [120, 120, Y], [700, 90, Y], [120, 420, Y], [690, 440, Y]],
    bolo: [[60, 250, BE], [400, 516, GR], [250, 490, PK], [300, 375, LB], [340, 255, B], [400, 255, Y], [460, 255, PK],
      [340, 195, O], [400, 195, O], [460, 195, O], [280, 470, Y], [340, 475, Y], [400, 470, Y], [460, 475, Y], [520, 470, Y],
      [110, 370, R], [690, 370, R], [120, 150, Y], [680, 150, Y]],
    comboio: [[400, 40, LB], [400, 580, LG], [520, 400, R], [570, 300, R], [615, 285, LB], [520, 300, GR], [520, 262, K], [685, 425, Y],
      [510, 470, GR], [620, 470, GR], [300, 470, GR], [400, 470, GR], [80, 470, GR], [180, 470, GR],
      [240, 480, LB], [350, 490, LB], [455, 485, LB], [565, 490, LB], [130, 490, LB], [420, 370, B], [315, 395, Y], [385, 395, Y], [55, 400, G], [130, 395, O]],
    coruja: [[400, 40, B], [680, 120, Y], [120, 90, Y], [220, 50, Y], [600, 60, Y], [400, 180, BR], [300, 165, BR], [500, 165, BR],
      [345, 240, Y], [455, 240, Y], [400, 330, O], [400, 395, BE], [255, 380, DR], [545, 380, DR], [400, 515, BR], [400, 580, B]],
    joaninha: [[60, 60, LB], [100, 90, Y], [600, 250, G], [250, 480, G], [180, 420, G], [380, 340, R], [520, 340, R],
      [400, 300, K], [410, 372, K], [500, 300, K], [490, 372, K], [450, 210, K], [450, 198, K], [440, 205, K], [395, 146, K], [505, 146, K]],
    robo: [[60, 300, LB], [315, 130, GR], [400, 50, R], [350, 160, Y], [450, 160, Y], [400, 252, GR], [285, 300, B], [335, 300, LB],
      [365, 340, O], [350, 425, R], [400, 425, Y], [450, 425, G], [235, 370, GR], [565, 370, GR], [235, 440, GR], [565, 440, GR],
      [335, 495, GR], [465, 495, GR], [335, 547, B], [465, 547, B], [120, 140, Y], [680, 140, Y], [130, 450, Y], [670, 450, Y]],
    baleia: [[400, 60, LB], [690, 90, Y], [400, 560, T], [300, 260, B], [640, 300, B], [560, 400, BE],
      [190, 400, BE], [260, 410, BE], [325, 415, BE], [395, 415, BE], [462, 410, BE], [530, 400, BE],
      [270, 95, LB], [395, 95, LB], [330, 80, LB]],
    cogumelos: [[400, 40, LB], [90, 90, Y], [300, 570, G], [650, 570, G], [220, 280, R], [320, 470, BE], [400, 480, BR], [338, 370, LB], [462, 370, LB],
      [630, 430, O], [690, 480, BE]],
    aviao: [[400, 40, LB], [690, 90, Y], [650, 290, LB], [260, 295, LB], [320, 295, LB], [380, 295, LB], [440, 295, LB], [500, 295, LB],
      [560, 295, LB], [320, 420, B], [380, 210, B], [180, 215, R]],
    polvo: [[60, 60, LB], [400, 580, BE], [290, 250, P], [270, 360, P], [330, 360, P], [390, 360, P], [450, 360, P], [510, 360, P],
      [300, 175, LI], [500, 185, LI], [400, 150, LI], [70, 540, G], [92, 450, G], [80, 585, G], [680, 565, O]],
    pinguim: [[400, 40, LB], [400, 150, B], [400, 232, O], [350, 525, O], [450, 525, O], [255, 350, B], [545, 350, B]]
  };

  window.SugestoesPintar = SUGESTOES;

  App.registarJogo({
    id: 'numeros',
    categoria: 'pintar',
    nome: 'Pintar por números',
    icone: '🔢',
    cor: 'azul',
    descricao: 'Cada número é uma cor',
    iniciar(ecra, ctx) {
      const partes = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
      const lista = DesenhosPintar.lista.filter(d => SUGESTOES[d.id]);
      const desenho = lista.find(d => d.id === partes[2]);
      if (!desenho) return PintarMotor.galeria(ecra, { tipo: 'numeros', lista, sugestoes: SUGESTOES, semExemplo: true });
      ctx.titulo('🔢 ' + desenho.nome);
      return PintarMotor.editor(ecra, ctx, { id: 'numeros:' + desenho.id, desenho, sugestao: SUGESTOES[desenho.id], numeros: true });
    }
  });

  App.registarJogo({
    id: 'guiada',
    categoria: 'pintar',
    nome: 'Pintura guiada',
    icone: '🖼️',
    cor: 'laranja',
    descricao: 'Pinta como no exemplo',
    iniciar(ecra, ctx) {
      const partes = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
      const lista = DesenhosPintar.lista.filter(d => SUGESTOES[d.id]);
      const desenho = lista.find(d => d.id === partes[2]);
      if (!desenho) return PintarMotor.galeria(ecra, { tipo: 'guiada', lista, sugestoes: SUGESTOES });
      ctx.titulo('🖼️ ' + desenho.nome);
      return PintarMotor.editor(ecra, ctx, { id: 'guiada:' + desenho.id, desenho, sugestao: SUGESTOES[desenho.id] });
    }
  });
})();

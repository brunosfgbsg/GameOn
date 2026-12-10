/* Imagens do jogo de puzzle. Desenhadas em SVG (sem ficheiros externos, funcionam offline).
 * Para acrescentar uma imagem: juntar { id, nome, svg } à lista. O SVG deve ser quadrado (600 x 600).
 */
(function () {
  'use strict';

  function svg(conteudo) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">' + conteudo + '</svg>';
  }

  // Pequenos ajudantes para não repetir desenhos
  function flor(x, y, cor) {
    let p = '';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      p += '<circle cx="' + (x + Math.cos(a) * 11).toFixed(1) + '" cy="' + (y + Math.sin(a) * 11).toFixed(1) + '" r="9" fill="' + cor + '"/>';
    }
    return '<path d="M' + x + ' ' + y + ' v40" stroke="#2f9e44" stroke-width="5"/>' + p + '<circle cx="' + x + '" cy="' + y + '" r="7" fill="#ffd23f"/>';
  }
  function nuvem(x, y, e) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + e + ')" fill="#fff">' +
      '<circle cx="0" cy="0" r="34"/><circle cx="40" cy="-14" r="42"/><circle cx="84" cy="0" r="32"/><rect x="0" y="0" width="84" height="32" rx="16"/></g>';
  }
  function raios(cx, cy, r1, r2, n, cor, largura) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      s += '<line x1="' + (cx + Math.cos(a) * r1).toFixed(1) + '" y1="' + (cy + Math.sin(a) * r1).toFixed(1) +
        '" x2="' + (cx + Math.cos(a) * r2).toFixed(1) + '" y2="' + (cy + Math.sin(a) * r2).toFixed(1) +
        '" stroke="' + cor + '" stroke-width="' + largura + '" stroke-linecap="round"/>';
    }
    return s;
  }
  function estrelasCeu(n, semente) {
    let s = '';
    let x = semente;
    const rnd = () => { x = (x * 9301 + 49297) % 233280; return x / 233280; };
    for (let i = 0; i < n; i++) {
      s += '<circle cx="' + (rnd() * 600).toFixed(0) + '" cy="' + (rnd() * 600).toFixed(0) + '" r="' + (1.5 + rnd() * 3).toFixed(1) + '" fill="#fff" opacity="' + (0.5 + rnd() * 0.5).toFixed(2) + '"/>';
    }
    return s;
  }

  const IMAGENS = [
    {
      id: 'casa',
      nome: 'Casa',
      svg: svg(
        '<defs><linearGradient id="c1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ec6ff"/><stop offset="1" stop-color="#c9ecff"/></linearGradient></defs>' +
        '<rect width="600" height="600" fill="url(#c1)"/>' +
        raios(495, 105, 62, 92, 12, '#ffb703', 10) + '<circle cx="495" cy="105" r="55" fill="#ffd23f"/>' +
        nuvem(70, 90, 1) + nuvem(250, 150, 0.7) +
        '<path d="M0 430 Q150 360 300 410 T600 390 V600 H0 Z" fill="#7bd35a"/>' +
        '<path d="M0 480 Q200 440 400 490 T600 470 V600 H0 Z" fill="#52b83a"/>' +
        // casa
        '<rect x="140" y="300" width="220" height="190" fill="#ff6b6b"/>' +
        '<path d="M115 310 L250 190 L385 310 Z" fill="#8d5524"/>' +
        '<rect x="300" y="205" width="32" height="70" fill="#6d4c41"/>' +
        '<rect x="220" y="390" width="62" height="100" rx="10" fill="#8d5524"/><circle cx="268" cy="442" r="6" fill="#ffd23f"/>' +
        '<rect x="160" y="335" width="50" height="50" rx="6" fill="#bde0fe" stroke="#fff" stroke-width="6"/>' +
        '<rect x="295" y="335" width="50" height="50" rx="6" fill="#bde0fe" stroke="#fff" stroke-width="6"/>' +
        // árvore
        '<rect x="455" y="330" width="34" height="140" fill="#8d5524"/>' +
        '<circle cx="472" cy="300" r="70" fill="#2f9e44"/><circle cx="430" cy="330" r="45" fill="#40c057"/><circle cx="515" cy="335" r="45" fill="#40c057"/>' +
        '<circle cx="450" cy="290" r="9" fill="#ff5d8f"/><circle cx="500" cy="320" r="9" fill="#ff5d8f"/><circle cx="470" cy="345" r="9" fill="#ff5d8f"/>' +
        flor(60, 520, '#ff5d8f') + flor(110, 545, '#9b5de5') + flor(400, 535, '#ff9f1c') + flor(540, 520, '#4f7cff')
      )
    },
    {
      id: 'peixe',
      nome: 'Peixinho',
      svg: svg(
        '<defs><linearGradient id="p1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#48cae4"/><stop offset="1" stop-color="#0077b6"/></linearGradient></defs>' +
        '<rect width="600" height="600" fill="url(#p1)"/>' +
        '<path d="M0 60 Q75 40 150 60 T300 60 T450 60 T600 60 V0 H0 Z" fill="#90e0ef" opacity="0.6"/>' +
        '<path d="M0 520 Q150 490 300 520 T600 510 V600 H0 Z" fill="#f4d58d"/>' +
        // algas
        '<path d="M60 600 C30 540 90 500 60 440 C40 400 80 370 70 330" stroke="#2f9e44" stroke-width="16" fill="none" stroke-linecap="round"/>' +
        '<path d="M110 600 C130 550 90 520 115 470" stroke="#52b83a" stroke-width="14" fill="none" stroke-linecap="round"/>' +
        '<path d="M520 600 C550 540 500 500 535 440 C555 400 520 370 540 320" stroke="#2f9e44" stroke-width="16" fill="none" stroke-linecap="round"/>' +
        // estrela do mar
        '<path d="M420 515 l12 26 28 3 -21 19 6 28 -25 -14 -25 14 6 -28 -21 -19 28 -3 Z" fill="#ff5d8f"/>' +
        // peixe grande
        '<path d="M420 300 L520 230 L505 300 L520 370 Z" fill="#ff7b00"/>' +
        '<ellipse cx="300" cy="300" rx="150" ry="105" fill="#ff9f1c"/>' +
        '<path d="M270 200 Q320 140 370 215 Z" fill="#ff7b00"/>' +
        '<path d="M290 395 Q320 450 360 385 Z" fill="#ff7b00"/>' +
        '<path d="M300 205 Q270 300 300 395" stroke="#fff" stroke-width="18" fill="none" opacity="0.85"/>' +
        '<path d="M360 215 Q335 300 360 385" stroke="#fff" stroke-width="14" fill="none" opacity="0.85"/>' +
        '<circle cx="215" cy="275" r="26" fill="#fff"/><circle cx="208" cy="278" r="13" fill="#2b2d42"/><circle cx="203" cy="272" r="4" fill="#fff"/>' +
        '<path d="M160 320 Q180 335 200 322" stroke="#2b2d42" stroke-width="6" fill="none" stroke-linecap="round"/>' +
        // peixinho azul
        '<path d="M520 120 l40 -22 v44 Z" fill="#3a0ca3"/><ellipse cx="490" cy="120" rx="42" ry="26" fill="#4361ee"/><circle cx="472" cy="114" r="6" fill="#fff"/>' +
        // bolhas
        '<circle cx="140" cy="230" r="14" fill="none" stroke="#fff" stroke-width="4"/><circle cx="120" cy="180" r="9" fill="none" stroke="#fff" stroke-width="4"/><circle cx="135" cy="140" r="6" fill="none" stroke="#fff" stroke-width="3"/>' +
        '<circle cx="250" cy="120" r="10" fill="none" stroke="#fff" stroke-width="4"/>'
      )
    },
    {
      id: 'foguetao',
      nome: 'Foguetão',
      svg: svg(
        '<defs><linearGradient id="f1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14213d"/><stop offset="1" stop-color="#3c096c"/></linearGradient></defs>' +
        '<rect width="600" height="600" fill="url(#f1)"/>' + estrelasCeu(70, 7) +
        // planeta com anel
        '<ellipse cx="130" cy="150" rx="105" ry="26" fill="none" stroke="#ffd23f" stroke-width="10" transform="rotate(-20 130 150)"/>' +
        '<circle cx="130" cy="150" r="62" fill="#9b5de5"/><path d="M75 130 Q130 115 190 135" stroke="#c77dff" stroke-width="12" fill="none"/>' +
        '<path d="M25 150 A105 26 0 0 0 235 150" fill="none" stroke="#ffd23f" stroke-width="10" transform="rotate(-20 130 150)"/>' +
        // lua
        '<circle cx="500" cy="480" r="80" fill="#ced4da"/><circle cx="470" cy="455" r="16" fill="#adb5bd"/><circle cx="525" cy="500" r="22" fill="#adb5bd"/><circle cx="510" cy="440" r="9" fill="#adb5bd"/>' +
        // foguetão
        '<g transform="rotate(25 320 300)">' +
        '<path d="M290 430 Q320 540 350 430 Z" fill="#ff9f1c"/><path d="M302 430 Q320 500 338 430 Z" fill="#ffd23f"/>' +
        '<path d="M260 380 L230 450 L280 420 Z" fill="#ef233c"/><path d="M380 380 L410 450 L360 420 Z" fill="#ef233c"/>' +
        '<path d="M320 120 C385 180 390 330 365 430 H275 C250 330 255 180 320 120 Z" fill="#f8f9fa"/>' +
        '<path d="M320 120 C350 145 368 175 377 210 H263 C272 175 290 145 320 120 Z" fill="#ef233c"/>' +
        '<circle cx="320" cy="280" r="36" fill="#4f7cff" stroke="#adb5bd" stroke-width="10"/><circle cx="308" cy="268" r="9" fill="#fff" opacity="0.8"/>' +
        '<rect x="305" y="430" width="30" height="16" fill="#adb5bd"/></g>' +
        // estrela grande
        '<path d="M470 70 l14 30 32 4 -24 22 7 32 -29 -16 -29 16 7 -32 -24 -22 32 -4 Z" fill="#ffd23f"/>'
      )
    },
    {
      id: 'gato',
      nome: 'Gatinho',
      svg: svg(
        '<rect width="600" height="600" fill="#ffe1ec"/>' +
        '<circle cx="80" cy="80" r="40" fill="#ffc8dd"/><circle cx="530" cy="90" r="55" fill="#ffc8dd"/><circle cx="560" cy="540" r="45" fill="#ffc8dd"/><circle cx="40" cy="520" r="30" fill="#ffc8dd"/>' +
        // novelo
        '<circle cx="480" cy="470" r="70" fill="#4f7cff"/><path d="M420 440 Q480 410 545 450 M415 480 Q480 450 550 490 M440 525 Q490 490 535 525" stroke="#a5c0ff" stroke-width="7" fill="none"/>' +
        '<path d="M415 500 C350 560 250 540 200 580" stroke="#4f7cff" stroke-width="7" fill="none"/>' +
        // orelhas
        '<path d="M130 230 L150 70 L260 160 Z" fill="#ff9f1c"/><path d="M160 200 L168 110 L230 165 Z" fill="#ffafcc"/>' +
        '<path d="M470 230 L450 70 L340 160 Z" fill="#ff9f1c"/><path d="M440 200 L432 110 L370 165 Z" fill="#ffafcc"/>' +
        // cabeça
        '<ellipse cx="300" cy="300" rx="190" ry="165" fill="#ff9f1c"/>' +
        '<path d="M300 140 v60 M260 148 l10 50 M340 148 l-10 50" stroke="#e76f00" stroke-width="12" stroke-linecap="round"/>' +
        '<ellipse cx="300" cy="370" rx="95" ry="70" fill="#fff3e0"/>' +
        // olhos
        '<ellipse cx="225" cy="285" rx="36" ry="44" fill="#fff"/><ellipse cx="375" cy="285" rx="36" ry="44" fill="#fff"/>' +
        '<ellipse cx="228" cy="292" rx="20" ry="30" fill="#2ec4a0"/><ellipse cx="372" cy="292" rx="20" ry="30" fill="#2ec4a0"/>' +
        '<ellipse cx="228" cy="295" rx="8" ry="20" fill="#2b2d42"/><ellipse cx="372" cy="295" rx="8" ry="20" fill="#2b2d42"/>' +
        '<circle cx="236" cy="275" r="6" fill="#fff"/><circle cx="380" cy="275" r="6" fill="#fff"/>' +
        // nariz e boca
        '<path d="M282 340 H318 L300 360 Z" fill="#ff5d8f"/>' +
        '<path d="M300 360 v15 M300 375 Q280 400 262 385 M300 375 Q320 400 338 385" stroke="#2b2d42" stroke-width="6" fill="none" stroke-linecap="round"/>' +
        // bigodes
        '<path d="M200 360 L95 340 M200 378 L90 385 M400 360 L505 340 M400 378 L510 385" stroke="#2b2d42" stroke-width="5" stroke-linecap="round"/>' +
        '<circle cx="190" cy="350" r="18" fill="#ff8fab" opacity="0.6"/><circle cx="410" cy="350" r="18" fill="#ff8fab" opacity="0.6"/>'
      )
    },
    {
      id: 'arco-iris',
      nome: 'Arco-íris',
      svg: svg(
        '<rect width="600" height="600" fill="#bde0fe"/>' +
        raios(90, 90, 50, 75, 10, '#ffb703', 8) + '<circle cx="90" cy="90" r="45" fill="#ffd23f"/>' +
        '<g fill="none" stroke-width="30">' +
        '<path d="M60 470 A240 240 0 0 1 540 470" stroke="#ef233c"/>' +
        '<path d="M90 470 A210 210 0 0 1 510 470" stroke="#ff9f1c"/>' +
        '<path d="M120 470 A180 180 0 0 1 480 470" stroke="#ffd23f"/>' +
        '<path d="M150 470 A150 150 0 0 1 450 470" stroke="#2ec4a0"/>' +
        '<path d="M180 470 A120 120 0 0 1 420 470" stroke="#4f7cff"/>' +
        '<path d="M210 470 A90 90 0 0 1 390 470" stroke="#9b5de5"/></g>' +
        nuvem(20, 440, 1.2) + nuvem(440, 440, 1.2) + nuvem(380, 90, 0.8) +
        '<path d="M0 520 Q300 480 600 520 V600 H0 Z" fill="#52b83a"/>' +
        flor(250, 540, '#ff5d8f') + flor(320, 555, '#ffd23f') + flor(390, 540, '#9b5de5') +
        // borboleta
        '<g transform="translate(470 240) rotate(-15)"><ellipse cx="-22" cy="-14" rx="24" ry="30" fill="#ff5d8f"/><ellipse cx="22" cy="-14" rx="24" ry="30" fill="#ff5d8f"/>' +
        '<ellipse cx="-16" cy="22" rx="16" ry="18" fill="#ff9f1c"/><ellipse cx="16" cy="22" rx="16" ry="18" fill="#ff9f1c"/>' +
        '<rect x="-5" y="-34" width="10" height="70" rx="5" fill="#2b2d42"/><path d="M-3 -32 L-14 -52 M3 -32 L14 -52" stroke="#2b2d42" stroke-width="3"/></g>'
      )
    },
    {
      id: 'barco',
      nome: 'Barco',
      svg: svg(
        '<defs><linearGradient id="b1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9f1c"/><stop offset="0.6" stop-color="#ffc8dd"/></linearGradient></defs>' +
        '<rect width="600" height="600" fill="url(#b1)"/>' +
        '<circle cx="300" cy="330" r="110" fill="#ffd23f"/>' +
        // ilha
        '<path d="M420 340 Q500 290 600 330 V360 H420 Z" fill="#f4d58d"/>' +
        '<path d="M520 320 Q515 240 535 180" stroke="#8d5524" stroke-width="12" fill="none"/>' +
        '<path d="M535 180 Q480 170 460 210 M535 180 Q590 170 600 210 M535 180 Q500 140 470 150 M535 180 Q570 140 595 150" stroke="#2f9e44" stroke-width="16" fill="none" stroke-linecap="round"/>' +
        // mar
        '<rect x="0" y="340" width="600" height="260" fill="#0096c7"/>' +
        '<path d="M0 400 q25 -15 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0" stroke="#48cae4" stroke-width="8" fill="none"/>' +
        '<path d="M0 500 q25 -15 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0" stroke="#48cae4" stroke-width="8" fill="none"/>' +
        // barco
        '<rect x="232" y="150" width="10" height="290" fill="#6d4c41"/>' +
        '<path d="M232 160 L232 400 L110 400 Z" fill="#fff"/><path d="M242 180 L242 400 L360 400 Z" fill="#f8f9fa"/>' +
        '<path d="M242 150 L300 165 L242 180 Z" fill="#ef233c"/>' +
        '<path d="M90 410 H390 L345 480 H135 Z" fill="#ef233c"/><path d="M110 440 H370" stroke="#fff" stroke-width="8"/>' +
        // gaivotas
        '<path d="M80 120 q20 -20 40 0 q20 -20 40 0 M380 90 q15 -15 30 0 q15 -15 30 0 M150 220 q12 -12 24 0 q12 -12 24 0" stroke="#2b2d42" stroke-width="6" fill="none" stroke-linecap="round"/>'
      )
    }
  ];

  IMAGENS.forEach(i => { i.url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(i.svg); });

  window.PuzzleImagens = IMAGENS;

  // ===== Fotografia tirada no iPad/iPhone (ou escolhida da galeria) =====
  const CHAVE_FOTO = 'puzzle:foto';

  function fotoGuardada() {
    const url = localStorage.getItem(CHAVE_FOTO);
    return url ? { id: 'foto', nome: 'A minha foto', frase: 'da tua fotografia', url } : null;
  }

  // Recorta o centro da fotografia num quadrado e guarda-a no dispositivo
  function prepararFoto(ficheiro) {
    return new Promise((ok, falha) => {
      const urlTemp = URL.createObjectURL(ficheiro);
      const img = new Image();
      img.onload = () => {
        const lado = Math.min(img.naturalWidth, img.naturalHeight);
        const tam = Math.min(900, lado);
        const tela = document.createElement('canvas');
        tela.width = tela.height = tam;
        tela.getContext('2d').drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 2, lado, lado, 0, 0, tam, tam);
        URL.revokeObjectURL(urlTemp);
        const url = tela.toDataURL('image/jpeg', 0.85);
        try { localStorage.setItem(CHAVE_FOTO, url); } catch (e) { /* sem espaço: usa só desta vez */ }
        ok({ id: 'foto', nome: 'A minha foto', frase: 'da tua fotografia', url });
      };
      img.onerror = () => { URL.revokeObjectURL(urlTemp); falha(); };
      img.src = urlTemp;
    });
  }

  // Grelha de escolha de imagem com os cartões de fotografia (usada pelo Quebra-cabeças e pelo Desliza)
  function grelhaImagens(aoEscolher) {
    const el = App.el;
    const grelha = el('div', { class: 'grelha puzzle-imagens' });
    const entrada = el('input', { type: 'file', accept: 'image/*', hidden: '' });
    entrada.addEventListener('change', () => {
      const f = entrada.files && entrada.files[0];
      if (!f) return;
      prepararFoto(f).then(aoEscolher).catch(() => App.mostrarAviso('Não foi possível abrir a fotografia.'));
    });
    grelha.appendChild(entrada);
    grelha.appendChild(el('button', {
      class: 'puzzle-imagem puzzle-foto-nova',
      onclick: () => { Comum.som('toque'); entrada.value = ''; entrada.click(); }
    }, [
      el('span', { class: 'puzzle-foto-icone', 'aria-hidden': 'true', text: '📷' }),
      el('span', { class: 'nome', text: 'Tirar foto' })
    ]));
    const guardada = fotoGuardada();
    [].concat(guardada ? [guardada] : [], IMAGENS).forEach(imagem => {
      grelha.appendChild(el('button', {
        class: 'puzzle-imagem',
        onclick: () => { Comum.som('toque'); aoEscolher(imagem); }
      }, [
        el('img', { src: imagem.url, alt: '', draggable: 'false' }),
        el('span', { class: 'nome', text: imagem.nome })
      ]));
    });
    return grelha;
  }

  window.PuzzleFoto = { grelhaImagens, fotoGuardada };
})();

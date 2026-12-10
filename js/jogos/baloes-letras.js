/* Jogo: Balões de letras. Ouve e vê uma letra e rebenta os balões que têm essa letra.
 * Toque no balão, ou carregar na tecla da letra no teclado.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const P = Portugues;

  const RONDAS = 10;
  const CORES = ['#ff5d8f', '#4f7cff', '#2ec4a0', '#ff9f1c', '#9b5de5', '#ffd23f', '#00b4d8'];

  const NIVEIS = [
    { id: 'maiusculas', nome: 'MAIÚSCULAS', icone: '🎈', cor: 'azul', descricao: 'Encontra o A no meio das letras', alvo: 'maiusculas', baloes: 'maiusculas' },
    { id: 'minusculas', nome: 'minúsculas', icone: '🎈', cor: 'rosa', descricao: 'Encontra o a no meio das letras', alvo: 'minusculas', baloes: 'minusculas' },
    { id: 'pares', nome: 'A e a', icone: '🔁', cor: 'roxo', descricao: 'Vês o A, rebentas o a', alvo: 'misto', baloes: 'misto' }
  ];

  function letrasDoNivel(nivel) {
    const M = P.permitidas('maiusculas');
    const m = P.permitidas('minusculas');
    if (nivel.alvo === 'maiusculas') return M;
    if (nivel.alvo === 'minusculas') return m;
    return M.filter(l => m.includes(l)); // as duas formas têm de estar escolhidas
  }

  function iniciar(ecra) {
    let limpar = null;

    function menu() {
      if (limpar) { limpar(); limpar = null; }
      C.escolherNivel(ecra, 'baloes-letras', 'Que letras queres rebentar?', NIVEIS, jogar);
    }

    function jogar(nivel) {
      const letras = letrasDoNivel(nivel);
      if (letras.length < 2) {
        P.semLetras(ecra, nivel.alvo === 'misto'
          ? 'Este jogo precisa de pelo menos 2 letras escolhidas em maiúscula e em minúscula.'
          : 'Este jogo precisa de pelo menos 2 letras escolhidas.', menu);
        return;
      }

      let ronda = 0;
      let perfeitas = 0;
      let erros = 0;
      let alvo = null;     // letra (minúscula) a procurar
      let mostrar = null;  // tipo em que a letra-alvo aparece
      let tipoBaloes = null;
      let porRebentar = 0;
      let bloqueado = false;
      let anterior = null;

      ecra.replaceChildren();
      const barra = C.barraProgresso(RONDAS);
      const letraAlvo = el('div', { class: 'baloes-alvo', 'aria-live': 'polite' });
      const ouvir = P.botaoOuvir(() => P.falarLetra(alvo), 'Ouvir a letra');
      const ceu = el('div', { class: 'baloes-ceu' });
      const mensagem = el('div', { class: 'mensagem', 'aria-live': 'polite' });

      ecra.appendChild(el('div', { class: 'jogo-baloes' }, [
        barra.el,
        el('div', { class: 'baloes-topo' }, [
          el('span', { class: 'baloes-pede', text: 'Rebenta os balões com' }),
          letraAlvo, ouvir
        ]),
        mensagem,
        ceu
      ]));

      function novaRonda() {
        erros = 0;
        bloqueado = false;
        mensagem.textContent = '';
        mensagem.className = 'mensagem';
        do { alvo = letras[C.aleatorio(0, letras.length - 1)]; } while (alvo === anterior && letras.length > 1);
        anterior = alvo;
        if (nivel.alvo === 'misto') {
          mostrar = Math.random() < 0.5 ? 'maiusculas' : 'minusculas';
          tipoBaloes = mostrar === 'maiusculas' ? 'minusculas' : 'maiusculas';
        } else {
          mostrar = tipoBaloes = nivel.alvo;
        }
        letraAlvo.textContent = P.escrever(alvo, mostrar);
        letraAlvo.classList.remove('saltar'); void letraAlvo.offsetWidth; letraAlvo.classList.add('saltar');

        // 7 balões: 2 ou 3 com a letra certa, os outros com letras diferentes
        const total = ronda < 4 ? 6 : 8;
        const certos = ronda < 4 ? 2 : 3;
        const outras = letras.filter(l => l !== alvo);
        const conteudo = [];
        for (let i = 0; i < certos; i++) conteudo.push(alvo);
        for (let i = certos; i < total; i++) conteudo.push(outras[C.aleatorio(0, outras.length - 1)]);
        porRebentar = certos;

        ceu.replaceChildren(...C.baralhar(conteudo).map((l, i) => {
          const cor = CORES[(i + ronda) % CORES.length];
          const b = el('button', {
            class: 'balao',
            'data-letra': l,
            'aria-label': 'Balão com a letra ' + P.escrever(l, tipoBaloes),
            onpointerdown: e => { e.preventDefault(); tocar(b); },
            onclick: e => { if (e.detail === 0) tocar(b); }
          }, [el('span', { class: 'balao-letra', text: P.escrever(l, tipoBaloes) })]);
          b.style.setProperty('--cor', cor);
          b.style.animationDelay = (-Math.random() * 3).toFixed(2) + 's';
          b.style.animationDuration = (2.6 + Math.random() * 1.4).toFixed(2) + 's';
          return b;
        }));
        setTimeout(() => P.falarLetra(alvo), 250);
      }

      function tocar(b) {
        if (bloqueado || b.classList.contains('rebentado')) return;
        if (b.dataset.letra === alvo) {
          b.classList.add('rebentado');
          C.som('certo');
          porRebentar--;
          if (porRebentar === 0) rondaCompleta();
        } else {
          erros++;
          C.som('errado');
          b.classList.remove('abanar'); void b.offsetWidth; b.classList.add('abanar');
          mensagem.textContent = 'Esse é o ' + P.escrever(b.dataset.letra, tipoBaloes) + '. Procura o ' + letraAlvo.textContent + '!';
          mensagem.className = 'mensagem errado';
          P.falarLetra(alvo);
        }
      }

      function rondaCompleta() {
        bloqueado = true;
        if (erros === 0) perfeitas++;
        barra.marcar(ronda, erros === 0 ? 'certo' : 'meio');
        mensagem.textContent = P.elogio();
        mensagem.className = 'mensagem certo';
        C.confetis(25);
        setTimeout(() => {
          ronda++;
          if (ronda >= RONDAS) terminar();
          else novaRonda();
        }, 1100);
      }

      function terminar() {
        if (limpar) { limpar(); limpar = null; }
        const estrelas = perfeitas >= 9 ? 3 : perfeitas >= 6 ? 2 : 1;
        C.guardar('baloes-letras:' + nivel.id, estrelas);
        C.ecraFinal(ecra, {
          estrelas,
          mensagem: 'Acertaste ' + perfeitas + ' de ' + RONDAS + ' sem enganos.',
          aoRepetir: () => jogar(nivel),
          aoVoltar: menu
        });
      }

      // Teclado físico: a tecla da letra rebenta um balão com essa letra
      function teclaFisica(e) {
        if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
        const l = Portugues.base(e.key);
        if (!P.ALFABETO.includes(l)) return;
        e.preventDefault();
        const balao = ceu.querySelector('.balao[data-letra="' + l + '"]:not(.rebentado)');
        if (balao) tocar(balao);
        else if (!bloqueado) { erros++; C.som('errado'); }
      }
      if (limpar) limpar();
      document.addEventListener('keydown', teclaFisica);
      limpar = () => document.removeEventListener('keydown', teclaFisica);

      novaRonda();
    }

    menu();
    return () => { if (limpar) limpar(); P.calar(); };
  }

  App.registarJogo({
    id: 'baloes-letras',
    categoria: 'portugues',
    nome: 'Balões de letras',
    icone: '🎈',
    cor: 'azul',
    descricao: 'Rebenta a letra certa',
    iniciar
  });
})();

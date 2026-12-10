/* Jogo: Contas. Somas e subtrações com números de um algarismo. */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;

  const PERGUNTAS = 10;
  const OBJETOS = ['🍎', '⭐', '🐟', '🌸', '🚗', '🍓', '🎈', '🐞'];

  const NIVEIS = [
    { id: 'somas-ate-10', nome: 'Somas até 10', icone: '➕', cor: 'verde', descricao: 'Ex.: 3 + 4' },
    { id: 'somas', nome: 'Somas', icone: '➕', cor: 'azul', descricao: 'Ex.: 8 + 7' },
    { id: 'subtracoes', nome: 'Subtrações', icone: '➖', cor: 'laranja', descricao: 'Ex.: 9 − 5' },
    { id: 'subtracoes-20', nome: 'Subtrações até 20', icone: '➖', cor: 'azul', descricao: 'Ex.: 15 − 7' },
    { id: 'misturadas', nome: 'Misturadas', icone: '🔀', cor: 'roxo', descricao: 'Somas e subtrações' },
    { id: 'medida', nome: 'À tua medida', icone: '🎯', cor: 'rosa', descricao: 'Fica mais difícil quando acertas' }
  ];
  // "À tua medida": a dificuldade sobe e desce sozinha (por criança), do nível 1 ao 4
  const NIVEIS_MEDIDA = ['somas-ate-10', 'somas', 'subtracoes', 'misturadas'];

  function gerarConta(nivel, anterior) {
    let a, b, op;
    for (let tentativa = 0; tentativa < 20; tentativa++) {
      op = (nivel === 'subtracoes' || nivel === 'subtracoes-20') ? '−' : nivel === 'misturadas' ? (Math.random() < 0.5 ? '+' : '−') : '+';
      if (op === '+') {
        if (nivel === 'somas-ate-10') { a = C.aleatorio(0, 9); b = C.aleatorio(0, 10 - a); }
        else { a = C.aleatorio(1, 9); b = C.aleatorio(1, 9); }
      } else if (nivel === 'subtracoes-20') {
        a = C.aleatorio(10, 20); b = C.aleatorio(1, Math.min(a, 12));
      } else {
        a = C.aleatorio(1, 9); b = C.aleatorio(0, a);
      }
      const chave = a + op + b;
      if (chave !== anterior) break;
    }
    return { a, b, op, resultado: op === '+' ? a + b : a - b, chave: a + op + b };
  }

  function grupoObjetos(n, emoji, riscados) {
    const g = el('div', { class: 'grupo-objetos', 'aria-hidden': 'true' });
    for (let i = 0; i < n; i++) {
      g.appendChild(el('span', { class: i >= n - (riscados || 0) ? 'riscado' : '', text: emoji }));
    }
    return g;
  }

  function iniciar(ecra) {
    let limpezaTeclado = null;

    function menu() {
      if (limpezaTeclado) { limpezaTeclado(); limpezaTeclado = null; }
      C.escolherNivel(ecra, 'contas', 'Que contas queres fazer?', NIVEIS, jogar);
    }

    function jogar(nivel) {
      let indice = 0;
      let certasPrimeira = 0;
      let conta = null;
      let resposta = '';
      let erros = 0;
      let bloqueado = false;
      const medida = nivel.id === 'medida' && window.Perfis ? Perfis.adaptativo('contas', { min: 1, max: NIVEIS_MEDIDA.length, subir: 4, descer: 2 }) : null;

      ecra.replaceChildren();
      const barra = C.barraProgresso(PERGUNTAS);
      const zonaConta = el('div', { class: 'conta' });
      const zonaAjuda = el('div', { class: 'ajuda-objetos' });
      const visor = el('div', { class: 'visor', 'aria-live': 'polite' });
      const mensagem = el('div', { class: 'mensagem', 'aria-live': 'polite' });
      const teclado = el('div', { class: 'teclado', role: 'group', 'aria-label': 'Teclado de números' });

      [7, 8, 9, 4, 5, 6, 1, 2, 3].forEach(d => teclado.appendChild(tecla(String(d), () => escrever(String(d)))));
      teclado.appendChild(tecla('⌫', apagar, 'tecla-apagar', 'Apagar'));
      teclado.appendChild(tecla('0', () => escrever('0')));
      teclado.appendChild(tecla('OK', confirmar, 'tecla-ok', 'Confirmar'));

      ecra.appendChild(el('div', { class: 'jogo-contas' }, [
        barra.el,
        el('div', { class: 'quadro' }, [zonaConta, zonaAjuda]),
        el('div', { class: 'lado-resposta' }, [visor, mensagem, teclado])
      ]));

      function tecla(texto, acao, classe, rotulo) {
        return el('button', {
          class: 'tecla ' + (classe || ''),
          'aria-label': rotulo || texto,
          text: texto,
          onpointerdown: e => { e.preventDefault(); acao(); },
          onclick: e => { if (e.detail === 0) acao(); } // teclado/leitor de ecrã
        });
      }

      function novaPergunta() {
        conta = gerarConta(medida ? NIVEIS_MEDIDA[medida.nivel - 1] : nivel.id, conta && conta.chave);
        resposta = '';
        erros = 0;
        bloqueado = false;
        mensagem.textContent = '';
        mensagem.className = 'mensagem';
        zonaConta.replaceChildren(
          el('span', { text: String(conta.a) }),
          el('span', { class: 'op', text: conta.op }),
          el('span', { text: String(conta.b) }),
          el('span', { class: 'op', text: '=' }),
          el('span', { class: 'incognita', text: '?' })
        );
        zonaConta.setAttribute('aria-label', conta.a + (conta.op === '+' ? ' mais ' : ' menos ') + conta.b + ' igual a quanto?');
        const emoji = OBJETOS[C.aleatorio(0, OBJETOS.length - 1)];
        if (conta.op === '+') {
          zonaAjuda.replaceChildren(grupoObjetos(conta.a, emoji), el('span', { class: 'op-pequeno', text: '+' }), grupoObjetos(conta.b, emoji));
        } else {
          zonaAjuda.replaceChildren(grupoObjetos(conta.a, emoji, conta.b));
        }
        atualizarVisor();
      }

      function atualizarVisor() {
        visor.textContent = resposta || ' ';
        visor.classList.toggle('vazio', !resposta);
      }

      function escrever(d) {
        if (bloqueado) return;
        if (resposta.length >= 2) return;
        if (resposta === '0') resposta = '';
        resposta += d;
        C.som('toque');
        atualizarVisor();
      }

      function apagar() {
        if (bloqueado) return;
        resposta = resposta.slice(0, -1);
        atualizarVisor();
      }

      function confirmar() {
        if (bloqueado || resposta === '') return;
        if (Number(resposta) === conta.resultado) {
          bloqueado = true;
          if (erros === 0) certasPrimeira++;
          const subiu = medida && erros === 0 && medida.registar(true).mudou > 0;
          barra.marcar(indice, erros === 0 ? 'certo' : 'meio');
          C.som('certo');
          zonaConta.querySelector('.incognita').textContent = String(conta.resultado);
          zonaConta.querySelector('.incognita').classList.add('resolvida');
          mensagem.textContent = ['Boa!', 'Muito bem!', 'Certo!', 'Isso mesmo!', 'Excelente!'][C.aleatorio(0, 4)];
          if (subiu) mensagem.textContent = 'Boa! Agora contas mais difíceis! 🚀';
          mensagem.className = 'mensagem certo';
          visor.classList.add('certo');
          setTimeout(() => {
            visor.classList.remove('certo');
            indice++;
            if (indice >= PERGUNTAS) terminar();
            else novaPergunta();
          }, 1100);
        } else {
          erros++;
          if (medida && erros === 1) medida.registar(false);
          C.som('errado');
          visor.classList.remove('abanar');
          void visor.offsetWidth;
          visor.classList.add('abanar');
          if (erros >= 2) {
            bloqueado = true;
            mensagem.textContent = 'A resposta é ' + conta.resultado + '.';
            mensagem.className = 'mensagem dica';
            resposta = String(conta.resultado);
            atualizarVisor();
            setTimeout(() => {
              bloqueado = false;
              resposta = '';
              atualizarVisor();
              mensagem.textContent = 'Agora escreve tu!';
            }, 1600);
          } else {
            mensagem.textContent = 'Quase! Tenta outra vez.';
            mensagem.className = 'mensagem errado';
            resposta = '';
            atualizarVisor();
          }
        }
      }

      function terminar() {
        if (limpezaTeclado) { limpezaTeclado(); limpezaTeclado = null; }
        const estrelas = certasPrimeira >= 9 ? 3 : certasPrimeira >= 6 ? 2 : 1;
        C.guardar('contas:' + nivel.id, estrelas);
        C.ecraFinal(ecra, {
          estrelas,
          mensagem: 'Acertaste ' + certasPrimeira + ' de ' + PERGUNTAS + ' à primeira.',
          aoRepetir: () => jogar(nivel),
          aoVoltar: menu
        });
      }

      // Teclado físico
      function teclaFisica(e) {
        if (/^[0-9]$/.test(e.key)) { escrever(e.key); e.preventDefault(); }
        else if (e.key === 'Backspace' || e.key === 'Delete') { apagar(); e.preventDefault(); }
        else if (e.key === 'Enter') { confirmar(); e.preventDefault(); }
      }
      if (limpezaTeclado) limpezaTeclado();
      document.addEventListener('keydown', teclaFisica);
      limpezaTeclado = () => document.removeEventListener('keydown', teclaFisica);

      novaPergunta();
    }

    menu();
    return () => { if (limpezaTeclado) limpezaTeclado(); };
  }

  App.registarJogo({
    id: 'contas',
    categoria: 'matematica',
    nome: 'Contas',
    icone: '➕',
    cor: 'roxo',
    descricao: 'Somas e subtrações',
    iniciar
  });
})();

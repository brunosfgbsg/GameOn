/* Motor comum dos jogos de Matemática de perguntas e respostas.
 *
 * MatQuiz.jogar(ecra, {
 *   chave: 'contar:ate-10',     // onde guardar as estrelas
 *   perguntas: 10,
 *   gerar(i, anterior) => {
 *     mostrar: Node,            // o que aparece no quadro
 *     aria: 'texto para leitor de ecrã',
 *     resposta: valor,
 *     opcoes: [valores] | null, // com opções: botões grandes; sem opções: teclado de números
 *     rotulo: v => Node|texto,  // como desenhar cada opção (opcional)
 *     chaveUnica: 'texto'       // para não repetir a pergunta anterior (opcional)
 *   },
 *   aoVoltar: () => {}          // botão "Escolher" do fim
 * })
 * Devolve uma função de limpeza (tira o teclado físico).
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const ELOGIOS = ['Boa!', 'Muito bem!', 'Certo!', 'Isso mesmo!', 'Excelente!', 'Fantástico!'];

  function jogar(ecra, cfg) {
    const TOTAL = cfg.perguntas || 10;
    let indice = 0;
    let certasPrimeira = 0;
    let pergunta = null;
    let resposta = '';
    let erros = 0;
    let bloqueado = false;
    let limpezaTeclado = null;

    ecra.replaceChildren();
    const barra = C.barraProgresso(TOTAL);
    const quadro = el('div', { class: 'quadro quadro-quiz', 'aria-live': 'polite' });
    const mensagem = el('div', { class: 'mensagem', 'aria-live': 'polite' });
    const zonaResposta = el('div', { class: 'lado-resposta' });
    ecra.appendChild(el('div', { class: 'jogo-contas jogo-quiz' }, [
      barra.el, quadro, el('div', { class: 'lado-resposta-quiz' }, [zonaResposta, mensagem])
    ]));

    function tecla(texto, acao, classe, rotulo) {
      return el('button', {
        class: 'tecla ' + (classe || ''),
        'aria-label': rotulo || texto,
        text: texto,
        onpointerdown: e => { e.preventDefault(); acao(); },
        onclick: e => { if (e.detail === 0) acao(); }
      });
    }

    let visor = null;
    function montarTeclado() {
      visor = el('div', { class: 'visor vazio', 'aria-live': 'polite', text: ' ' });
      const teclado = el('div', { class: 'teclado', role: 'group', 'aria-label': 'Teclado de números' });
      [7, 8, 9, 4, 5, 6, 1, 2, 3].forEach(d => teclado.appendChild(tecla(String(d), () => escrever(String(d)))));
      teclado.appendChild(tecla('⌫', apagar, 'tecla-apagar', 'Apagar'));
      teclado.appendChild(tecla('0', () => escrever('0')));
      teclado.appendChild(tecla('OK', () => confirmar(resposta), 'tecla-ok', 'Confirmar'));
      zonaResposta.replaceChildren(visor, teclado);
    }

    function montarOpcoes() {
      visor = null;
      const grelha = el('div', { class: 'opcoes' + (pergunta.opcoes.length > 4 ? ' opcoes-muitas' : '') });
      pergunta.opcoes.forEach(v => {
        const r = pergunta.rotulo ? pergunta.rotulo(v) : String(v);
        const b = el('button', { class: 'opcao', 'data-valor': String(v) });
        if (typeof r === 'string') { b.textContent = r; if (r.length > 6) b.classList.add('texto-longo'); } else b.appendChild(r);
        if (pergunta.rotuloAria) b.setAttribute('aria-label', pergunta.rotuloAria(v));
        b.addEventListener('click', () => confirmar(v, b));
        grelha.appendChild(b);
      });
      zonaResposta.replaceChildren(grelha);
    }

    function atualizarVisor() {
      if (!visor) return;
      visor.textContent = resposta || ' ';
      visor.classList.toggle('vazio', !resposta);
    }

    function escrever(d) {
      if (bloqueado || !visor) return;
      const max = Math.max(2, String(pergunta.resposta).length);
      if (resposta.length >= max) return;
      if (resposta === '0') resposta = '';
      resposta += d;
      C.som('toque');
      atualizarVisor();
    }

    function apagar() {
      if (bloqueado || !visor) return;
      resposta = resposta.slice(0, -1);
      atualizarVisor();
    }

    function nova() {
      let p;
      for (let t = 0; t < 15; t++) {
        p = cfg.gerar(indice, pergunta);
        if (!pergunta || !p.chaveUnica || p.chaveUnica !== pergunta.chaveUnica) break;
      }
      pergunta = p;
      resposta = '';
      erros = 0;
      bloqueado = false;
      mensagem.textContent = '';
      mensagem.className = 'mensagem';
      quadro.replaceChildren(pergunta.mostrar);
      if (pergunta.aria) quadro.setAttribute('aria-label', pergunta.aria);
      if (pergunta.opcoes) montarOpcoes(); else montarTeclado();
    }

    function iguais(a, b) { return String(a) === String(b); }

    function confirmar(valor, botao) {
      if (bloqueado || valor === '' || valor === undefined) return;
      if (iguais(valor, pergunta.resposta)) {
        bloqueado = true;
        if (erros === 0) certasPrimeira++;
        barra.marcar(indice, erros === 0 ? 'certo' : 'meio');
        C.som('certo');
        mensagem.textContent = ELOGIOS[C.aleatorio(0, ELOGIOS.length - 1)];
        mensagem.className = 'mensagem certo';
        if (botao) botao.classList.add('certa');
        if (visor) visor.classList.add('certo');
        if (pergunta.aoAcertar) pergunta.aoAcertar();
        setTimeout(() => {
          indice++;
          if (indice >= TOTAL) terminar(); else nova();
        }, 1100);
      } else {
        erros++;
        C.som('errado');
        if (botao) { botao.classList.add('errada'); botao.disabled = true; }
        if (visor) { visor.classList.remove('abanar'); void visor.offsetWidth; visor.classList.add('abanar'); }
        if (erros >= 2 && visor) {
          bloqueado = true;
          mensagem.textContent = 'A resposta é ' + pergunta.resposta + '.';
          mensagem.className = 'mensagem dica';
          resposta = String(pergunta.resposta);
          atualizarVisor();
          setTimeout(() => { bloqueado = false; resposta = ''; atualizarVisor(); mensagem.textContent = 'Agora escreve tu!'; }, 1600);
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
      const limite3 = Math.ceil(TOTAL * 0.9), limite2 = Math.ceil(TOTAL * 0.6);
      const estrelas = certasPrimeira >= limite3 ? 3 : certasPrimeira >= limite2 ? 2 : 1;
      C.guardar(cfg.chave, estrelas);
      C.ecraFinal(ecra, {
        estrelas,
        mensagem: 'Acertaste ' + certasPrimeira + ' de ' + TOTAL + ' à primeira.',
        aoRepetir: cfg.aoRepetir || (() => { limpezaTeclado = jogar(ecra, cfg); }),
        aoVoltar: cfg.aoVoltar
      });
    }

    function teclaFisica(e) {
      if (!pergunta) return;
      if (visor) {
        if (/^[0-9]$/.test(e.key)) { escrever(e.key); e.preventDefault(); }
        else if (e.key === 'Backspace' || e.key === 'Delete') { apagar(); e.preventDefault(); }
        else if (e.key === 'Enter') { confirmar(resposta); e.preventDefault(); }
      } else if (/^[1-9]$/.test(e.key)) {
        const b = zonaResposta.querySelectorAll('.opcao')[Number(e.key) - 1];
        if (b && !b.disabled) b.click();
      }
    }
    document.addEventListener('keydown', teclaFisica);
    limpezaTeclado = () => document.removeEventListener('keydown', teclaFisica);

    nova();
    return () => { if (limpezaTeclado) limpezaTeclado(); };
  }

  // Opções de resposta: a certa mais outras perto dela, sem repetir, dentro de [min, max]
  function opcoesPerto(certa, quantas, min, max, distancia) {
    const s = new Set([certa]);
    let tentativas = 0;
    while (s.size < quantas && tentativas++ < 200) {
      const v = certa + C.aleatorio(-(distancia || 3), distancia || 3);
      if (v >= min && v <= max) s.add(v);
    }
    for (let v = min; s.size < quantas && v <= max; v++) s.add(v);
    return C.baralhar(Array.from(s));
  }

  // Ajuda a criar jogos com escolha de nível + quiz
  function criarJogo({ id, nome, icone, cor, descricao, texto, niveis, perguntas, gerar }) {
    App.registarJogo({
      id, categoria: 'matematica', nome, icone, cor, descricao,
      iniciar(ecra) {
        let limpar = null;
        function menu() {
          if (limpar) { limpar(); limpar = null; }
          C.escolherNivel(ecra, id, texto, niveis, comecar);
        }
        function comecar(nivel) {
          if (limpar) limpar();
          limpar = jogar(ecra, {
            chave: id + ':' + nivel.id,
            perguntas: nivel.perguntas || perguntas || 10,
            gerar: (i, anterior) => gerar(nivel, i, anterior),
            aoVoltar: menu,
            aoRepetir: () => comecar(nivel)
          });
        }
        menu();
        return () => { if (limpar) limpar(); };
      }
    });
  }

  window.MatQuiz = { jogar, opcoesPerto, criarJogo };
})();

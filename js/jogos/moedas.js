/* Jogo: Loja (moedas e euros). A criança paga o preço certo com moedas e notas.
 * Toca numa moeda da carteira para a pôr no balcão; toca no balcão para a tirar.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const RONDAS = 6;

  // valores em cêntimos
  const DINHEIRO = {
    1000: { texto: '10 €', tipo: 'nota', cor: 'nota-10' },
    500: { texto: '5 €', tipo: 'nota', cor: 'nota-5' },
    200: { texto: '2 €', tipo: 'moeda', cor: 'moeda-bimetal' },
    100: { texto: '1 €', tipo: 'moeda', cor: 'moeda-bimetal-inv' },
    50: { texto: '50c', tipo: 'moeda', cor: 'moeda-ouro' },
    20: { texto: '20c', tipo: 'moeda', cor: 'moeda-ouro' },
    10: { texto: '10c', tipo: 'moeda', cor: 'moeda-ouro' },
    5: { texto: '5c', tipo: 'moeda', cor: 'moeda-cobre' },
    2: { texto: '2c', tipo: 'moeda', cor: 'moeda-cobre' },
    1: { texto: '1c', tipo: 'moeda', cor: 'moeda-cobre' }
  };

  const PRODUTOS = ['🍎', '🍌', '🧃', '🍪', '🧸', '🎈', '✏️', '📒', '🍦', '🥐', '🚗', '⚽', '🖍️', '🍫', '🪀', '🧁'];

  const NIVEIS = [
    { id: 'euros', nome: 'Euros', icone: '💶', cor: 'verde', descricao: 'Preços de 1 € a 10 €', moedas: [100, 200, 500], precos: () => C.aleatorio(1, 10) * 100 },
    { id: 'centimos', nome: 'Cêntimos', icone: '🪙', cor: 'laranja', descricao: 'Preços até 1 €', moedas: [10, 20, 50], precos: () => C.aleatorio(1, 9) * 10 },
    { id: 'misto', nome: 'Euros e cêntimos', icone: '💰', cor: 'azul', descricao: 'Ex.: 2,50 €', moedas: [10, 20, 50, 100, 200, 500], precos: () => C.aleatorio(1, 8) * 100 + [0, 50, 20, 70, 30, 80][C.aleatorio(0, 5)] },
    { id: 'grande', nome: 'Compras grandes', icone: '🛍️', cor: 'roxo', descricao: 'Preços até 20 €', moedas: [100, 200, 500, 1000, 50], precos: () => C.aleatorio(6, 20) * 100 + (Math.random() < 0.4 ? 50 : 0) }
  ];

  function formatar(c) {
    if (c < 100) return c + ' cêntimos';
    const e = Math.floor(c / 100), r = c % 100;
    return r ? e + ',' + String(r).padStart(2, '0') + ' €' : e + ' €';
  }

  function peca(valor, onclick) {
    const d = DINHEIRO[valor];
    return el('button', {
      class: 'dinheiro ' + d.tipo + ' ' + d.cor,
      'aria-label': formatar(valor),
      onclick
    }, [el('span', { text: d.texto })]);
  }

  function iniciar(ecra) {
    function menu() {
      C.escolherNivel(ecra, 'moedas', 'Que loja queres?', NIVEIS, jogar);
    }

    function jogar(nivel) {
      let ronda = 0, perfeitas = 0, erros = 0, preco = 0, balcao = [], bloqueado = false, anterior = null;

      ecra.replaceChildren();
      const barra = C.barraProgresso(RONDAS);
      const zonaProduto = el('div', { class: 'loja-produto' });
      const zonaBalcao = el('div', { class: 'loja-balcao', 'aria-label': 'Dinheiro no balcão' });
      const total = el('div', { class: 'loja-total', 'aria-live': 'polite' });
      const carteira = el('div', { class: 'loja-carteira', 'aria-label': 'Carteira' });
      const mensagem = el('div', { class: 'mensagem', 'aria-live': 'polite' });
      const btnPagar = el('button', { class: 'btn-grande cor-verde', text: '✅ Pagar', onclick: pagar });
      const btnLimpar = el('button', { class: 'btn-grande cor-rosa', text: '↩️ Tirar tudo', onclick: () => { if (!bloqueado) { balcao = []; desenhar(); } } });

      ecra.appendChild(el('div', { class: 'jogo-loja' }, [
        barra.el,
        zonaProduto,
        el('div', { class: 'loja-meio' }, [
          el('p', { class: 'loja-legenda', text: 'Balcão (toca para tirar):' }),
          zonaBalcao, total
        ]),
        mensagem,
        el('p', { class: 'loja-legenda', text: 'A tua carteira (toca para pagar):' }),
        carteira,
        el('div', { class: 'final-botoes' }, [btnLimpar, btnPagar])
      ]));

      nivel.moedas.slice().sort((a, b) => b - a).forEach(v => {
        carteira.appendChild(peca(v, () => {
          if (bloqueado) return;
          if (balcao.length >= 20) return;
          C.som('toque');
          balcao.push(v);
          desenhar();
        }));
      });

      function novaRonda() {
        do { preco = nivel.precos(); } while (preco === anterior);
        anterior = preco;
        balcao = [];
        erros = 0;
        bloqueado = false;
        const prod = PRODUTOS[C.aleatorio(0, PRODUTOS.length - 1)];
        zonaProduto.replaceChildren(
          el('span', { class: 'loja-emoji', 'aria-hidden': 'true', text: prod }),
          el('div', { class: 'loja-etiqueta' }, [el('span', { text: 'Custa' }), el('strong', { text: formatar(preco) })])
        );
        mensagem.textContent = '';
        mensagem.className = 'mensagem';
        desenhar();
      }

      function desenhar() {
        zonaBalcao.replaceChildren(...balcao.map((v, i) => peca(v, () => {
          if (bloqueado) return;
          balcao.splice(i, 1);
          desenhar();
        })));
        if (!balcao.length) zonaBalcao.appendChild(el('span', { class: 'loja-vazio', text: 'Ainda não puseste dinheiro' }));
        const soma = balcao.reduce((a, b) => a + b, 0);
        total.textContent = 'Puseste: ' + (soma ? formatar(soma) : '0 €');
      }

      function pagar() {
        if (bloqueado) return;
        const soma = balcao.reduce((a, b) => a + b, 0);
        if (soma === preco) {
          bloqueado = true;
          if (erros === 0) perfeitas++;
          barra.marcar(ronda, erros === 0 ? 'certo' : 'meio');
          C.som('certo');
          C.confetis(30);
          mensagem.textContent = 'Obrigado! Pagaste certinho!';
          mensagem.className = 'mensagem certo';
          setTimeout(() => { ronda++; if (ronda >= RONDAS) terminar(); else novaRonda(); }, 1500);
        } else {
          erros++;
          C.som('errado');
          mensagem.textContent = soma > preco
            ? 'Puseste demais! Tira ' + formatar(soma - preco) + '.'
            : (soma === 0 ? 'Toca nas moedas da carteira para pagar.' : 'Ainda falta ' + formatar(preco - soma) + '.');
          mensagem.className = 'mensagem errado';
        }
      }

      function terminar() {
        const estrelas = perfeitas >= RONDAS ? 3 : perfeitas >= 4 ? 2 : 1;
        C.guardar('moedas:' + nivel.id, estrelas);
        C.ecraFinal(ecra, {
          estrelas,
          mensagem: 'Pagaste ' + perfeitas + ' de ' + RONDAS + ' compras à primeira.',
          aoRepetir: () => jogar(nivel),
          aoVoltar: menu
        });
      }

      novaRonda();
    }

    menu();
  }

  App.registarJogo({
    id: 'moedas', categoria: 'matematica', nome: 'Loja', icone: '🛒', cor: 'laranja',
    descricao: 'Moedas e euros', iniciar
  });
})();

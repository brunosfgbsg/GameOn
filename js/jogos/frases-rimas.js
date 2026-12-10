/* Jogo: Frases e rimas.
 *  - Frases: ler a frase e escolher a palavra que falta (com imagem).
 *  - Rimas: escolher a palavra que rima com a palavra dada.
 * Só aparecem frases e palavras feitas com as letras escolhidas pelo adulto.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const P = Portugues;

  const RONDAS = 8;

  // A palavra entre {} é a que falta (tem de estar na lista de palavras com imagem)
  const FRASES = [
    'O gato bebe {leite}.', 'O {sol} brilha no céu.', 'A {lua} aparece à noite.', 'O {pato} nada no lago.',
    'O {peixe} vive no mar.', 'A {abelha} faz mel.', 'O {cão} faz ão ão.', 'O pai dá um beijo à {mãe}.',
    'A {bola} é redonda.', 'O {bebé} dorme.', 'Eu como uma {maçã}.', 'A {chave} abre a porta.',
    'O {comboio} anda na linha.', 'O {barco} anda no mar.', 'O {avião} voa no céu.', 'O {coelho} come a cenoura.',
    'O {galo} canta de manhã.', 'A {flor} cheira bem.', 'O rato come {queijo}.', 'Eu calço a {bota}.',
    'Eu como {pão}.', 'A {neve} é fria.', 'O {gelado} é doce e frio.', 'O tio tem um {pato}.',
    'A tia tapa o {pote}.', 'O tio tapa o {pote}.', 'O {pato} pia.', 'O pato e a {pata}.', 'O pai e a {tia}.',
    'A tia e o {tio}.', 'O {pé} do pato.', 'O {pai} tem um apito.', 'Eu toco {tambor}.', 'O {sapo} salta no lago.',
    'A {zebra} tem riscas.', 'A {girafa} tem o pescoço comprido.', 'O {elefante} é muito grande.',
    'O macaco come {banana}.', 'A {vela} dá luz.', 'O {sino} faz dlim dlão.', 'O {lobo} uiva à lua.',
    'A {chuva} molha a rua.', 'Eu desenho com o {lápis}.', 'Eu cheiro com o {nariz}.', 'Eu como {sopa}.',
    'A {uva} é doce.', 'A {vaca} dá leite.', 'O {urso} come mel.', 'O {cavalo} corre muito.',
    'A {foca} nada no mar.', 'A {estrela} brilha.', 'O {dado} tem seis lados.', 'O {carro} anda na rua.',
    'A {casa} tem uma porta.', 'O {bolo} tem velas.', 'A {mota} faz barulho.', 'O {ovo} é da galinha.'
  ];

  const NIVEIS = [
    { id: 'frases-maiusculas', nome: 'Frases', icone: '📝', cor: 'azul', descricao: 'EM MAIÚSCULAS', modo: 'frases', tipo: 'maiusculas' },
    { id: 'frases-minusculas', nome: 'Frases', icone: '📝', cor: 'verde', descricao: 'em minúsculas', modo: 'frases', tipo: 'minusculas' },
    { id: 'rimas', nome: 'Rimas', icone: '🎵', cor: 'rosa', descricao: 'GATO rima com PATO', modo: 'rimas', tipo: 'misto' }
  ];

  const porPalavra = new Map(P.PALAVRAS.map(p => [p.palavra, p]));

  // ----- Rimas: o fim da palavra a partir da vogal tónica -----
  function rima(p) {
    const s = p.silabas.map(x => x.toLowerCase());
    const ultima = s[s.length - 1];
    const aguda = s.length === 1 || /[áéíóúâêôã]|[lrz]$|ão$|ãe$|im$|um$/.test(ultima);
    if (s.some((x, i) => i < s.length - 2 && /[áéíóúâêô]/.test(x))) return null; // esdrúxulas: não usar
    const deVogal = x => { const m = x.match(/[aeiouáéíóúâêôã].*$/); return m ? m[0] : x; };
    const r = aguda ? deVogal(ultima) : deVogal(s[s.length - 2]) + ultima;
    return P.base(r).replace(/[^a-z]/g, '') + (/ã/.test(r) ? '~' : '');
  }

  function iniciar(ecra) {
    let limpar = null;

    function menu() {
      if (limpar) { limpar(); limpar = null; }
      C.escolherNivel(ecra, 'frases-rimas', 'O que queres ler?', NIVEIS, jogar);
    }

    // Perguntas possíveis para o nível, com as letras escolhidas
    function perguntas(nivel) {
      const lista = [];
      if (nivel.modo === 'frases') {
        const t = nivel.tipo;
        const letras = P.permitidas(t);
        const maiusculas = P.permitidas('maiusculas');
        const palavrasOk = P.PALAVRAS.filter(p => p.imagem && P.palavraPermitida(p.palavra, t, letras));
        FRASES.forEach(f => {
          const resposta = f.match(/\{(.+?)\}/)[1];
          const p = porPalavra.get(resposta);
          if (!p || !p.imagem) return;
          const texto = f.replace(/[{}]/g, '');
          const palavras = texto.toLowerCase().split(/[^a-zà-ÿ]+/).filter(Boolean);
          if (!palavras.every(w => P.palavraPermitida(w, t, letras))) return;
          const outras = palavrasOk.filter(x => x.palavra !== resposta);
          if (outras.length < 2) return;
          // Frase em minúsculas começa com maiúscula se essa letra estiver escolhida
          let mostrar = P.escrever(f, t);
          if (t === 'minusculas' && maiusculas.includes(P.base(f[0]))) mostrar = f[0].toUpperCase() + mostrar.slice(1);
          lista.push({ tipo: t, resposta: p, opcoes: outras, frase: mostrar });
        });
      } else {
        ['minusculas', 'maiusculas'].forEach(t => {
          const letras = P.permitidas(t);
          const ok = P.PALAVRAS.filter(p => p.imagem && P.palavraPermitida(p.palavra, t, letras));
          const grupos = new Map();
          ok.forEach(p => { const r = rima(p); if (r) { if (!grupos.has(r)) grupos.set(r, []); grupos.get(r).push(p); } });
          for (const [r, g] of grupos) {
            if (g.length < 2) continue;
            const outras = ok.filter(p => rima(p) !== r);
            if (outras.length < 2) continue;
            g.forEach(p => lista.push({ tipo: t, palavra: p, rimas: g.filter(x => x !== p), opcoes: outras }));
          }
        });
      }
      return lista;
    }

    function jogar(nivel) {
      const todas = perguntas(nivel);
      if (todas.length < 2) {
        P.semLetras(ecra, nivel.modo === 'frases'
          ? 'Com as letras escolhidas há poucas frases para ler.'
          : 'Com as letras escolhidas há poucas palavras que rimam.', menu);
        return;
      }
      const vistas = new Set();
      const jogo = C.baralhar(todas).filter(q => {
        const k = q.frase || q.palavra.palavra;
        if (vistas.has(k)) return false;
        vistas.add(k);
        return true;
      }).slice(0, RONDAS);
      const total = jogo.length;

      let ronda = 0;
      let perfeitas = 0;
      let erros = 0;
      let bloqueado = false;

      ecra.replaceChildren();
      const barra = C.barraProgresso(total);
      const quadro = el('div', { class: 'quadro pt-quadro fr-quadro' });
      const escolhas = el('div', { class: 'fr-escolhas', role: 'group', 'aria-label': 'Palavras para escolher' });
      const mensagem = el('div', { class: 'mensagem', 'aria-live': 'polite' });
      ecra.appendChild(el('div', { class: 'jogo-frases' }, [barra.el, quadro, mensagem, escolhas]));

      let atual = null;
      let certa = null;

      function novaRonda() {
        atual = jogo[ronda];
        erros = 0;
        bloqueado = false;
        mensagem.textContent = '';
        mensagem.className = 'mensagem';
        const t = atual.tipo;
        let opcoes;
        if (nivel.modo === 'frases') {
          certa = atual.resposta;
          const [antes, depois] = atual.frase.split(/\{.+?\}/);
          quadro.replaceChildren(
            el('p', { class: 'fr-frase' }, [
              el('span', { text: antes }),
              el('span', { class: 'fr-espaco', text: '?' }),
              el('span', { text: depois })
            ])
          );
          opcoes = [certa].concat(C.baralhar(atual.opcoes).slice(0, 2));
        } else {
          certa = atual.rimas[C.aleatorio(0, atual.rimas.length - 1)];
          quadro.replaceChildren(
            el('p', { class: 'fr-pergunta', text: 'Qual rima com…' }),
            el('div', { class: 'fr-rima' }, [
              el('span', { class: 'fr-rima-imagem', 'aria-hidden': 'true', text: atual.palavra.imagem }),
              el('span', { class: 'fr-rima-palavra', text: P.escrever(atual.palavra.palavra, t) })
            ])
          );
          opcoes = [certa].concat(C.baralhar(atual.opcoes).slice(0, 2));
        }
        escolhas.replaceChildren(...C.baralhar(opcoes).map(p => el('button', {
          class: 'fr-escolha', 'data-palavra': p.palavra,
          onclick: e => escolher(p, e.currentTarget)
        }, [
          el('span', { class: 'fr-escolha-imagem', 'aria-hidden': 'true', text: p.imagem }),
          el('span', { class: 'fr-escolha-palavra', text: P.escrever(p.palavra, t) })
        ])));
      }

      function escolher(p, botao) {
        if (bloqueado) return;
        if (p === certa) {
          bloqueado = true;
          if (erros === 0) perfeitas++;
          barra.marcar(ronda, erros === 0 ? 'certo' : 'meio');
          C.som('certo');
          botao.classList.add('certo');
          const espaco = quadro.querySelector('.fr-espaco');
          if (espaco) { espaco.textContent = P.escrever(p.palavra, atual.tipo); espaco.classList.add('resolvido'); }
          mensagem.textContent = P.elogio();
          mensagem.className = 'mensagem certo';
          setTimeout(() => {
            ronda++;
            if (ronda >= total) terminar();
            else novaRonda();
          }, 1500);
        } else {
          erros++;
          C.som('errado');
          botao.classList.add('errado');
          botao.disabled = true;
          mensagem.textContent = nivel.modo === 'frases' ? 'Lê a frase outra vez.' : 'Essa não rima. Repara no fim da palavra!';
          mensagem.className = 'mensagem errado';
        }
      }

      function terminar() {
        const estrelas = perfeitas >= total - 1 ? 3 : perfeitas >= total / 2 ? 2 : 1;
        C.guardar('frases-rimas:' + nivel.id, estrelas);
        C.ecraFinal(ecra, {
          estrelas,
          mensagem: 'Acertaste ' + perfeitas + ' de ' + total + ' à primeira.',
          aoRepetir: () => jogar(nivel),
          aoVoltar: menu
        });
      }

      novaRonda();
    }

    menu();
    return () => { if (limpar) limpar(); };
  }

  App.registarJogo({
    id: 'frases-rimas',
    categoria: 'portugues',
    nome: 'Frases e rimas',
    icone: '📝',
    cor: 'laranja',
    descricao: 'Completa a frase e descobre a rima',
    iniciar
  });

  window.FrasesRimas = { rima }; // para testes
})();

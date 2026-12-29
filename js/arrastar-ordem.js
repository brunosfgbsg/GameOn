/* Arrastar elementos para mudar a ordem (ex.: jogadores que jogam à vez).
 *
 * ArrastarOrdem.ligar(itens, { pegas(item) -> [elementos], aoMudar(itensNaNovaOrdem) })
 *  - os itens são irmãos, em lista ou lado a lado (também em várias linhas);
 *  - arrasta-se pelas "pegas" (com dedo, caneta ou rato); um toque simples numa pega continua a ser um toque;
 *  - com teclado: setas numa pega mudam o item de sítio.
 */
(function () {
  'use strict';
  const LIMIAR = 8;      // px até começar a arrastar
  const TOLERANCIA = 28; // igual ao toque.js: se o dedo mexeu pouco e nada mudou, foi um toque

  function ligar(itens, o) {
    itens = itens.slice();
    let cancelarAtual = null;

    // muda o item de sítio na página, com os outros a deslizarem para o novo lugar
    function mudar(de, para) {
      const antes = new Map(itens.map(i => [i, i.getBoundingClientRect()]));
      const marca = document.createComment('');
      itens[itens.length - 1].after(marca);
      itens.splice(para, 0, itens.splice(de, 1)[0]);
      itens.forEach(i => { limpar(i); marca.before(i); });
      marca.remove();
      const calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      o.aoMudar(itens.slice());
      if (calmo) return;
      itens.forEach(i => {
        if (!i.isConnected || !i.animate) return;
        const a = antes.get(i), d = i.getBoundingClientRect();
        i.animate([{ transform: 'translate(' + (a.left - d.left) + 'px,' + (a.top - d.top) + 'px)' }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
      });
    }
    function limpar(i) { i.style.transform = ''; i.classList.remove('ordem-pegado', 'ordem-vizinho'); }

    function comecar(item, pega, e) {
      if (e.button > 0 || e.isPrimary === false) return;
      if (cancelarAtual) cancelarAtual();
      const id = e.pointerId, x0 = e.clientX, y0 = e.clientY, de = itens.indexOf(item);
      let sitios = null, para = de, maximo = 0;

      function mover(ev) {
        if (ev.pointerId !== id) return;
        const dx = ev.clientX - x0, dy = ev.clientY - y0;
        maximo = Math.max(maximo, Math.hypot(dx, dy));
        if (!sitios) {
          if (maximo < LIMIAR) return;
          sitios = itens.map(i => i.getBoundingClientRect());
          itens.forEach(i => i.classList.add(i === item ? 'ordem-pegado' : 'ordem-vizinho'));
        }
        item.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.04)';
        // o lugar mais perto do centro do item que está a ser arrastado
        const r = sitios[de], cx = r.left + r.width / 2 + dx, cy = r.top + r.height / 2 + dy;
        let perto = Infinity;
        sitios.forEach((s, k) => {
          const d = Math.hypot(s.left + s.width / 2 - cx, s.top + s.height / 2 - cy);
          if (d < perto) { perto = d; para = k; }
        });
        itens.forEach((i, k) => {
          if (k === de) return;
          const novo = k > de && k <= para ? k - 1 : k < de && k >= para ? k + 1 : k;
          i.style.transform = novo === k ? '' : 'translate(' + (sitios[novo].left - sitios[k].left) + 'px,' + (sitios[novo].top - sitios[k].top) + 'px)';
        });
      }
      function acabar() {
        document.removeEventListener('pointermove', mover);
        document.removeEventListener('pointerup', largar);
        document.removeEventListener('pointercancel', cancelar);
        cancelarAtual = null;
      }
      function cancelar(ev) {
        if (ev && ev.pointerId !== id) return;
        acabar();
        itens.forEach(limpar);
      }
      function largar(ev) {
        if (ev.pointerId !== id) return;
        acabar();
        const toque = para === de && maximo <= TOLERANCIA;
        // o "click" do browser logo a seguir a arrastar não conta
        let houveClick = false;
        const apanhar = c => {
          if (!pega.contains(c.target)) return;
          houveClick = true;
          if (!toque) { c.preventDefault(); c.stopImmediatePropagation(); }
        };
        window.addEventListener('click', apanhar, true);
        setTimeout(() => {
          window.removeEventListener('click', apanhar, true);
          // o Safari nem sempre envia o "click" se o dedo mexeu um pouco
          if (toque && maximo > 0 && !houveClick && pega.isConnected) pega.click();
        }, 120);
        if (para === de) itens.forEach(limpar); else mudar(de, para);
      }
      cancelarAtual = cancelar;
      document.addEventListener('pointermove', mover);
      document.addEventListener('pointerup', largar);
      document.addEventListener('pointercancel', cancelar);
    }

    itens.forEach(item => o.pegas(item).forEach(pega => {
      pega.classList.add('ordem-pega');
      pega.addEventListener('pointerdown', e => comecar(item, pega, e));
      pega.addEventListener('dragstart', e => e.preventDefault());
      pega.addEventListener('keydown', e => {
        const passo = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
        if (!passo) return;
        e.preventDefault();
        const de = itens.indexOf(item), para = de + passo;
        if (para < 0 || para >= itens.length) return;
        mudar(de, para);
        if (pega.isConnected) pega.focus();
      });
    }));
  }

  // Ordem guardada: uma permutação de 1..max (se estiver estragada, volta à normal)
  function validar(lista, max) {
    const normal = Array.from({ length: max }, (_, i) => i + 1);
    return Array.isArray(lista) && lista.length === max && normal.every(n => lista.includes(n)) ? lista.slice() : normal;
  }

  window.ArrastarOrdem = { ligar, validar };
})();

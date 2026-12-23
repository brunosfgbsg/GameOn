/* Toque: sem zoom e sem scroll nos ecrãs principais (pedido do Bruno).
 *
 * - Zoom da página bloqueado: pinça (iPhone/iPad), duplo toque, Ctrl + roda / pinça no trackpad e Ctrl +/−/0.
 *   Os editores de pintura têm o seu próprio zoom (dentro da folha) e continuam a funcionar.
 * - A página nunca se mexe nem "salta" (efeito elástico). Só se pode deslizar dentro de zonas que
 *   precisam mesmo disso: listas maiores que o ecrã (ex.: menu num iPhone pequeno), janelas com muito
 *   texto, a pauta da música, campos de texto e barras de volume.
 */
(function () {
  'use strict';

  // --- zoom ---
  const parar = e => e.preventDefault();
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, parar, { passive: false }));
  // Ctrl + roda (inclui a pinça no trackpad do Mac); a pintura trata a sua roda antes e faz zoom só na folha
  document.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) e.preventDefault(); }, { passive: false });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '_', '0'].indexOf(e.key) >= 0) e.preventDefault();
  });

  // --- scroll ---
  // Há algum elemento entre o alvo e o topo que consiga deslizar na direção do gesto?
  function podeDeslizar(alvo, dx, dy) {
    for (let n = alvo; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
      const cs = getComputedStyle(n);
      // se o que fica de fora é só o espaço vazio de baixo (padding) e pouco mais, o conteúdo está todo à vista: não desliza
      const sobra = (parseFloat(cs.paddingBottom) || 0) + 12;
      if (dy !== 0 && /(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + sobra) {
        if ((dy > 0 && n.scrollTop > 0) || (dy < 0 && n.scrollTop + n.clientHeight < n.scrollHeight - 1)) return true;
      }
      if (dx !== 0 && /(auto|scroll)/.test(cs.overflowX) && n.scrollWidth > n.clientWidth + 1) {
        if ((dx > 0 && n.scrollLeft > 0) || (dx < 0 && n.scrollLeft + n.clientWidth < n.scrollWidth - 1)) return true;
      }
    }
    return false;
  }

  let inicio = null;
  document.addEventListener('touchstart', e => {
    const t = e.touches[0];
    inicio = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
  }, { passive: true });

  document.addEventListener('touchmove', e => {
    if (!e.cancelable) return;
    // dois ou mais dedos: nunca zoom da página (a pintura usa eventos "pointer" e não é afetada)
    if (e.touches.length > 1) { e.preventDefault(); return; }
    const alvo = e.target instanceof Element ? e.target : null;
    if (!alvo || !inicio) { e.preventDefault(); return; }
    // campos de texto e barras de deslizar (volume, etc.) funcionam normalmente
    if (alvo.closest('input, textarea, select, [contenteditable="true"]')) return;
    const t = e.touches[0];
    const dx = t.clientX - inicio.x, dy = t.clientY - inicio.y;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return; // ainda sem direção
    const vertical = Math.abs(dy) >= Math.abs(dx);
    if (!podeDeslizar(alvo, vertical ? 0 : dx, vertical ? dy : 0)) e.preventDefault();
  }, { passive: false });

  // Duplo toque no Safari antigo: o CSS (touch-action) já trata disto nos iPad/iPhone atuais
  document.addEventListener('dblclick', parar, { passive: false });

  // --- toques que o iPad/iPhone não reconhece ---
  // O Safari só conta como toque se o dedo quase não se mexer. As crianças costumam arrastar um
  // pouco o dedo e o botão não reage. Se o dedo começou e acabou no mesmo botão, mexeu pouco e
  // nada deslizou, e o Safari não enviou o "click", enviamo-lo nós.
  const CLICAVEL = 'button, a[href], [role="button"], [role="radio"], [role="tab"], [role="checkbox"], label, summary';
  const TOLERANCIA = 28; // px que o dedo pode andar
  let toqueBotao = null;
  let clickRecente = null;

  function contentoresComScroll(n) {
    const lista = [];
    for (; n && n !== document.documentElement; n = n.parentElement) {
      if (n.scrollHeight > n.clientHeight || n.scrollWidth > n.clientWidth) lista.push([n, n.scrollTop, n.scrollLeft]);
    }
    return lista;
  }
  function trataGestosSozinho(n) {
    // peças de arrastar, telas de pintar, palcos de jogo: tratam o dedo à sua maneira
    for (; n && n !== document.body; n = n.parentElement) {
      if (getComputedStyle(n).touchAction === 'none') return true;
    }
    return false;
  }

  document.addEventListener('touchstart', e => {
    toqueBotao = null;
    if (e.touches.length !== 1) return;
    const alvo = e.target instanceof Element ? e.target.closest(CLICAVEL) : null;
    if (!alvo || alvo.disabled || alvo.closest('input, textarea, select') || trataGestosSozinho(alvo)) return;
    const t = e.touches[0];
    toqueBotao = { el: alvo, x: t.clientX, y: t.clientY, scrolls: contentoresComScroll(alvo) };
  }, { passive: true, capture: true });

  document.addEventListener('touchend', e => {
    const tb = toqueBotao; toqueBotao = null;
    if (!tb || e.touches.length) return;
    const t = e.changedTouches[0];
    if (Math.hypot(t.clientX - tb.x, t.clientY - tb.y) > TOLERANCIA) return;
    if (tb.scrolls.some(([n, top, left]) => n.scrollTop !== top || n.scrollLeft !== left)) return; // foi para deslizar
    const r = tb.el.getBoundingClientRect();
    const dentro = t.clientX >= r.left - 8 && t.clientX <= r.right + 8 && t.clientY >= r.top - 8 && t.clientY <= r.bottom + 8;
    if (!dentro || !tb.el.isConnected) return;
    const fim = performance.now();
    setTimeout(() => {
      if (clickRecente && clickRecente.el === tb.el && clickRecente.t >= fim - 50) return; // o Safari já tratou
      if (tb.el.isConnected && !tb.el.disabled) tb.el.click();
    }, 120);
  }, { passive: true, capture: true });

  document.addEventListener('click', e => {
    const el = e.target instanceof Element ? e.target.closest(CLICAVEL) : null;
    if (el) clickRecente = { el, t: performance.now() };
  }, true);

  // --- ao mudar de ecrã dentro de um jogo (menu → jogo), voltar ao topo ---
  function vigiarEcra() {
    const ecra = document.getElementById('ecra');
    if (!ecra || !window.MutationObserver) return;
    let primeiro = ecra.firstElementChild;
    new MutationObserver(() => {
      if (ecra.firstElementChild !== primeiro) { primeiro = ecra.firstElementChild; ecra.scrollTop = 0; }
    }).observe(ecra, { childList: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vigiarEcra);
  else vigiarEcra();
})();

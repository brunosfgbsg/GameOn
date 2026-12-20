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
      if (dy !== 0 && /(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 1) {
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
})();

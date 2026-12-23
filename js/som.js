/* Som: um único AudioContext partilhado por toda a app (efeitos, música, instrumentos, animais, jogos 3D).
 *
 * No iPhone/iPad, um contexto que passou pelo segundo plano pode ficar "interrupted", ou dizer que está
 * "running" e não dar som, e nem sempre recupera com resume() (WebKit 263627, 276687, 281566).
 * Por isso:
 *  - ao sair da app, o contexto é fechado; no primeiro toque depois de voltar cria-se um novo;
 *  - uma interrupção sem sair da app (chamada, Siri, alarme) é retomada no toque seguinte e, se o relógio
 *    do som continuar parado, o contexto é trocado por um novo no toque a seguir.
 *
 * Usar sempre Som.contexto() na altura de tocar (pode dar null) e nunca new AudioContext() nem close().
 * Quem guarda nós ligados (ganhos, filtros) refaz-los quando o contexto devolvido é outro.
 * O evento 'som-renovado' (window) avisa que o contexto foi trocado com a app aberta.
 */
(function () {
  'use strict';
  const AC = window.AudioContext || window.webkitAudioContext;
  const ESPERA = 600; // ms para o som arrancar depois de um toque

  let ctx = null;
  let acordado = false; // já houve um toque desde que a app abriu ou voltou?
  let avariado = false;
  let vigia = null;

  function retomar() {
    if (ctx.state === 'running') return;
    try { const p = ctx.resume(); if (p && p.catch) p.catch(() => null); } catch (e) { /* tenta no próximo toque */ }
  }

  // Sem toque não há som no iOS: devolve null para os sons não se acumularem e saírem todos juntos
  function contexto() {
    if (!AC || !acordado || document.hidden) return null;
    if (!ctx || ctx.state === 'closed') {
      try { ctx = new AC(); } catch (e) { ctx = null; return null; }
    }
    retomar();
    return ctx;
  }

  function fechar() {
    clearTimeout(vigia);
    vigia = null;
    avariado = false;
    const velho = ctx;
    ctx = null;
    if (!velho || velho.state === 'closed') return;
    try { const p = velho.close(); if (p && p.catch) p.catch(() => null); } catch (e) { /* já estava fechado */ }
  }

  function vigiar() {
    if (vigia || !ctx) return;
    const alvo = ctx, antes = ctx.currentTime;
    vigia = setTimeout(() => {
      vigia = null;
      if (alvo === ctx && !document.hidden) avariado = ctx.state !== 'running' || ctx.currentTime === antes;
    }, ESPERA);
  }

  function aoTocar(e) {
    if (document.hidden) return;
    acordado = true;
    // No iOS só o fim do toque autoriza o som; o "pointerdown" serve para os outros browsers
    const autoriza = e.type !== 'pointerdown';
    if (avariado && autoriza) {
      fechar();
      if (contexto()) window.dispatchEvent(new Event('som-renovado'));
    } else if (ctx) {
      contexto();
    }
    if (autoriza) vigiar();
  }
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(t => window.addEventListener(t, aoTocar, true));

  function aoSair() {
    acordado = false;
    fechar();
    try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { /* sem voz */ }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) aoSair(); });
  window.addEventListener('pagehide', aoSair);

  window.Som = { contexto };
})();

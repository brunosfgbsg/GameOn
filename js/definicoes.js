/* Ecrã de definições, com separadores:
 *  - Geral: versão, procurar atualizações, som e progresso
 *  - Letras: letras maiúsculas e minúsculas que podem aparecer nos jogos de Português
 */
(function () {
  'use strict';
  const el = App.el;

  function lerVersao(texto) {
    const m = texto.match(/VERSAO_APP\s*=\s*'([^']+)'/);
    return m ? m[1] : null;
  }

  async function versaoNoServidor() {
    const resp = await fetch('js/versao.js?verificar=' + Date.now(), { cache: 'no-store' });
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    return lerVersao(await resp.text());
  }

  // Instala a versão nova (service worker novo) e recarrega a app
  async function instalarAtualizacao(estado) {
    estado('A descarregar a versão nova…', 'a-trabalhar');
    const recarregar = () => location.reload();
    if (!('serviceWorker' in navigator)) return recarregar();
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return recarregar();
    navigator.serviceWorker.addEventListener('controllerchange', recarregar, { once: true });
    setTimeout(recarregar, 15000); // segurança: recarrega na mesma
    try { await reg.update(); } catch (e) { recarregar(); }
    // Se não houver nada para instalar (já estava instalado), recarrega logo
    if (!reg.installing && !reg.waiting) setTimeout(recarregar, 1500);
  }

  function mostrar(ecra) {
    const atual = window.VERSAO_APP || '?';

    // ----- Atualizações -----
    const estadoTexto = el('p', { class: 'def-estado', 'aria-live': 'polite', text: 'Versão instalada: ' + atual });
    const btnProcurar = el('button', { class: 'btn-grande cor-azul', text: '🔄 Procurar atualizações' });
    const btnAtualizar = el('button', { class: 'btn-grande cor-verde', hidden: '', text: '⬇️ Atualizar agora' });

    function estado(texto, classe) {
      estadoTexto.textContent = texto;
      estadoTexto.className = 'def-estado ' + (classe || '');
    }

    btnProcurar.addEventListener('click', async () => {
      if (!navigator.onLine) return estado('Sem internet. Liga-te a uma rede e tenta outra vez.', 'erro');
      btnProcurar.disabled = true;
      estado('A procurar…', 'a-trabalhar');
      try {
        const nova = await versaoNoServidor();
        if (nova && nova !== atual) {
          estado('Há uma versão nova: ' + nova + ' (tens a ' + atual + ').', 'novidade');
          btnAtualizar.textContent = '⬇️ Atualizar para ' + nova;
          btnAtualizar.hidden = false;
          btnProcurar.hidden = true;
        } else {
          estado('Já tens a versão mais recente (' + atual + ').', 'ok');
        }
      } catch (e) {
        estado('Não foi possível procurar. Tenta mais tarde.', 'erro');
      }
      btnProcurar.disabled = false;
    });

    btnAtualizar.addEventListener('click', () => {
      btnAtualizar.disabled = true;
      instalarAtualizacao(estado);
    });

    // ----- Som -----
    const btnSom = el('button', { class: 'btn-grande cor-roxo' });
    function desenharSom() {
      btnSom.textContent = localStorage.getItem('som') === 'off' ? '🔇 Som desligado' : '🔊 Som ligado';
    }
    btnSom.addEventListener('click', () => {
      localStorage.setItem('som', localStorage.getItem('som') === 'off' ? 'on' : 'off');
      desenharSom();
      window.dispatchEvent(new Event('som-mudou'));
    });
    desenharSom();

    // ----- Progresso (dois toques para confirmar) -----
    const btnApagar = el('button', { class: 'btn-grande cor-rosa', text: '🗑️ Apagar estrelas' });
    let confirmar = null;
    btnApagar.addEventListener('click', () => {
      if (!confirmar) {
        btnApagar.textContent = 'Tens a certeza? Toca outra vez';
        confirmar = setTimeout(() => { confirmar = null; btnApagar.textContent = '🗑️ Apagar estrelas'; }, 4000);
        return;
      }
      clearTimeout(confirmar);
      confirmar = null;
      Object.keys(localStorage).filter(k => k.startsWith('estrelas:')).forEach(k => localStorage.removeItem(k));
      btnApagar.textContent = '✅ Estrelas apagadas';
    });

    const geral = el('div', { class: 'definicoes' }, [
      el('section', { class: 'def-cartao' }, [
        el('h2', { text: 'Atualizações' }),
        estadoTexto,
        el('div', { class: 'def-botoes' }, [btnProcurar, btnAtualizar])
      ]),
      el('section', { class: 'def-cartao' }, [
        el('h2', { text: 'Som' }),
        el('div', { class: 'def-botoes' }, [btnSom])
      ]),
      el('section', { class: 'def-cartao' }, [
        el('h2', { text: 'Progresso' }),
        el('p', { class: 'def-estado', text: 'As estrelas ficam guardadas neste dispositivo.' }),
        el('div', { class: 'def-botoes' }, [btnApagar])
      ]),
      el('p', { class: 'versao', text: 'GameOn ' + atual })
    ]);

    // ----- Separadores -----
    const separadores = [
      { id: 'geral', nome: '⚙️ Geral', conteudo: () => geral },
      { id: 'letras', nome: '🔤 Letras', conteudo: () => window.Portugues ? Portugues.editorLetras() : el('p', { text: '' }) }
    ];
    const zona = el('div', { class: 'def-conteudo' });
    const barra = el('div', { class: 'def-separadores', role: 'tablist' });
    function abrir(id) {
      sessionStorage.setItem('definicoes:separador', id);
      barra.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.id === id ? 'true' : 'false'));
      zona.replaceChildren(separadores.find(s => s.id === id).conteudo());
    }
    separadores.forEach(s => barra.appendChild(el('button', {
      class: 'def-separador', role: 'tab', 'data-id': s.id, text: s.nome, onclick: () => abrir(s.id)
    })));
    ecra.replaceChildren(barra, zona);
    const ultimo = sessionStorage.getItem('definicoes:separador');
    abrir(separadores.some(s => s.id === ultimo) ? ultimo : 'geral');
  }

  window.Definicoes = { mostrar };
})();

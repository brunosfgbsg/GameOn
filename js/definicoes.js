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

  // Versão que está realmente instalada: a da cache do service worker (não a do ficheiro, que pode ser mais recente)
  async function versaoInstalada() {
    try {
      const nomes = await caches.keys();
      const n = nomes.find(x => x.startsWith('gameon-'));
      if (n) return n.slice('gameon-'.length);
    } catch (e) { /* sem caches */ }
    return window.VERSAO_APP || '?';
  }

  // Apaga tudo o que está guardado e descarrega a app outra vez da internet (último recurso)
  async function reinstalarDoZero() {
    try {
      const nomes = await caches.keys();
      await Promise.all(nomes.map(n => caches.delete(n)));
      // Renova também a cópia do browser (cache HTTP) de cada ficheiro da app
      const html = await (await fetch('index.html?verificar=' + Date.now(), { cache: 'reload' })).text();
      const ficheiros = Array.from(html.matchAll(/(?:src|href)="([^"]+\.(?:js|css|webmanifest|png|svg))"/g), m => m[1])
        .filter(f => !/^https?:/.test(f));
      await Promise.all(['index.html', './', 'sw.js', 'js/versao.js'].concat(ficheiros)
        .map(f => fetch(f + (f.includes('?') ? '&' : '?') + 'verificar=1', { cache: 'reload' }).then(() => fetch(f, { cache: 'reload' })).catch(() => null)));
      const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
      if (reg) await reg.update().catch(() => null);
    } catch (e) { /* continua */ }
    setTimeout(() => location.reload(), 2500);
  }

  // Instala a versão nova (service worker novo) e recarrega a app.
  // Se o browser não instalar nada em poucos segundos, reinstala do zero.
  async function instalarAtualizacao(estado) {
    estado('A descarregar a versão nova…', 'a-trabalhar');
    if (!('serviceWorker' in navigator)) return location.reload();
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return reinstalarDoZero();
    let feito = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { feito = true; location.reload(); }, { once: true });
    setTimeout(() => { if (!feito) reinstalarDoZero(); }, 8000);
    try { await reg.update(); } catch (e) { return reinstalarDoZero(); }
    if (!reg.installing && !reg.waiting) setTimeout(() => { if (!feito) reinstalarDoZero(); }, 2500);
  }

  function mostrar(ecra) {
    let atual = window.VERSAO_APP || '?';

    // ----- Atualizações -----
    const estadoTexto = el('p', { class: 'def-estado', 'aria-live': 'polite', text: 'Versão instalada: ' + atual });
    const btnProcurar = el('button', { class: 'btn-grande cor-azul', text: '🔄 Procurar atualizações' });
    const btnAtualizar = el('button', { class: 'btn-grande cor-verde', hidden: '', text: '⬇️ Atualizar agora' });

    function estado(texto, classe) {
      estadoTexto.textContent = texto;
      estadoTexto.className = 'def-estado ' + (classe || '');
    }
    // Rodapé com os créditos (fica no fundo de todos os separadores). Fica SEMPRE em inglês, seja qual for o idioma (pedido do Bruno).
    const creditos = el('p', { class: 'def-creditos', text: 'GameOn ' + atual + ' · ' + (window.CREDITOS_APP || '') });
    versaoInstalada().then(v => { atual = v; creditos.textContent = 'GameOn ' + v + ' · ' + (window.CREDITOS_APP || ''); if (estadoTexto.textContent.startsWith('Versão instalada')) estado('Versão instalada: ' + v); });

    // Recurso para quando algo corre mal: apaga a cópia guardada e descarrega tudo outra vez
    const btnReinstalar = el('button', { class: 'btn-grande cor-laranja', text: '♻️ Reinstalar a app' });
    let confirmarReinstalar = null;
    btnReinstalar.addEventListener('click', () => {
      if (!navigator.onLine) return estado('Sem internet. Liga-te a uma rede e tenta outra vez.', 'erro');
      if (!confirmarReinstalar) {
        btnReinstalar.textContent = 'Tens a certeza? Toca outra vez';
        confirmarReinstalar = setTimeout(() => { confirmarReinstalar = null; btnReinstalar.textContent = '♻️ Reinstalar a app'; }, 4000);
        return;
      }
      clearTimeout(confirmarReinstalar);
      btnReinstalar.disabled = true;
      estado('A reinstalar…', 'a-trabalhar');
      reinstalarDoZero();
    });

    btnProcurar.addEventListener('click', async () => {
      if (!navigator.onLine) return estado('Sem internet. Liga-te a uma rede e tenta outra vez.', 'erro');
      btnProcurar.disabled = true;
      estado('A procurar…', 'a-trabalhar');
      try {
        atual = await versaoInstalada();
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

    // ----- Música ambiente -----
    const btnMusica = el('button', { class: 'btn-grande cor-verde' });
    function desenharMusica() {
      btnMusica.textContent = localStorage.getItem('musica') === 'off' ? '🎵 Música desligada' : '🎶 Música ligada';
    }
    btnMusica.addEventListener('click', () => {
      localStorage.setItem('musica', localStorage.getItem('musica') === 'off' ? 'on' : 'off');
      desenharMusica();
      window.dispatchEvent(new Event('som-mudou'));
    });
    desenharMusica();

    // ----- Voz em inglês (jogos de Inglês) -----
    const btnVozEN = el('button', { class: 'btn-grande cor-azul' });
    function desenharVozEN() {
      btnVozEN.textContent = localStorage.getItem('voz-ingles') === 'off' ? '🇬🇧 Voz em inglês desligada' : '🇬🇧 Voz em inglês ligada';
    }
    btnVozEN.addEventListener('click', () => {
      localStorage.setItem('voz-ingles', localStorage.getItem('voz-ingles') === 'off' ? 'on' : 'off');
      desenharVozEN();
      if (localStorage.getItem('voz-ingles') !== 'off' && window.Ingles) Ingles.falar('Hello!');
    });
    desenharVozEN();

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

    // ----- Botão de saltar (jogos 3D): tamanho -----
    const CHAVE_T = (window.Caminho3D && Caminho3D.CHAVE_TAMANHO_SALTAR) || 'caminho3d:tamanho-saltar';
    const escalaAtual = () => (window.Caminho3D && Caminho3D.escalaSaltar) ? Caminho3D.escalaSaltar() : 1;
    function barraTamanho(aoMudar) {
      const saida = el('output', { text: Math.round(escalaAtual() * 100) + '%' });
      const barra = el('input', { type: 'range', min: '60', max: '220', step: '10', value: String(Math.round(escalaAtual() * 100)), 'aria-label': 'Tamanho do botão de saltar' });
      barra.addEventListener('input', () => {
        const v = +barra.value / 100;
        try { localStorage.setItem(CHAVE_T, String(v)); } catch (_) { /* ok */ }
        saida.textContent = barra.value + '%';
        if (aoMudar) aoMudar(v);
      });
      return { el: el('div', { class: 'saltar-tamanho' }, [el('span', { text: 'Pequeno' }), barra, el('span', { text: 'Grande' }), saida]), barra, saida };
    }
    const tamanhoGeral = barraTamanho();
    // ecrã de jogo a fingir, com o botão no tamanho e no sítio reais (vertical ou horizontal, como o aparelho estiver)
    function previsualizar() {
      const botao = el('div', { class: 'cam3d-saltar', 'aria-hidden': 'true' }, [
        el('span', { class: 'cam3d-saltar-seta', text: '⬆️' }), el('span', { text: 'Saltar' }),
        el('span', { class: 'cam3d-saltar-pega', text: '✥' })
      ]);
      botao.style.setProperty('--escala-saltar', escalaAtual());
      try {
        const g = JSON.parse(localStorage.getItem('caminho3d:botao-saltar'));
        if (g && isFinite(g.x) && isFinite(g.y)) { botao.style.left = (g.x * 100) + '%'; botao.style.top = (g.y * 100) + '%'; botao.style.bottom = 'auto'; botao.classList.add('posto'); }
      } catch (_) { /* ok */ }
      const t = barraTamanho(v => botao.style.setProperty('--escala-saltar', v));
      const fundo = el('div', { class: 'saltar-previa', role: 'dialog', 'aria-label': 'Pré-visualização do botão de saltar' }, [
        el('span', { class: 'saltar-previa-pipo', 'aria-hidden': 'true', text: '🐱' }),
        botao,
        el('div', { class: 'saltar-previa-painel' }, [
          el('b', { text: 'Assim fica o botão no jogo' }),
          t.el,
          el('button', { class: 'btn-grande cor-azul', type: 'button', text: '✔️ Fechar', onclick: () => {
            fundo.remove();
            tamanhoGeral.barra.value = t.barra.value; tamanhoGeral.saida.textContent = t.saida.textContent;
          } })
        ])
      ]);
      document.body.appendChild(fundo);
    }
    const btnPrevia = el('button', { class: 'btn-grande cor-verde', type: 'button', text: '👀 Pré-visualizar', onclick: previsualizar });
    const btnRepor = el('button', { class: 'btn-grande cor-laranja', type: 'button', text: '↩️ Tamanho e sítio de origem', onclick: () => {
      try { localStorage.removeItem(CHAVE_T); localStorage.removeItem('caminho3d:botao-saltar'); } catch (_) { /* ok */ }
      tamanhoGeral.barra.value = '100'; tamanhoGeral.saida.textContent = '100%';
      App.mostrarAviso('O botão de saltar voltou ao tamanho e ao sítio de origem.');
    } });

    const geral = el('div', { class: 'definicoes' }, [
      el('section', { class: 'def-cartao' }, [
        el('h2', { text: 'Atualizações' }),
        estadoTexto,
        el('div', { class: 'def-botoes' }, [btnProcurar, btnAtualizar, btnReinstalar])
      ]),
      el('section', { class: 'def-cartao' }, [
        el('h2', { text: 'Som' }),
        el('p', { class: 'def-estado', text: 'A música calma toca baixinho enquanto a app está aberta (só se o som estiver ligado).' }),
        el('p', { class: 'def-estado', text: 'A voz em inglês diz as palavras nos jogos de Inglês (se o dispositivo tiver voz inglesa).' }),
        el('div', { class: 'def-botoes' }, [btnSom, btnMusica, btnVozEN])
      ]),
      el('section', { class: 'def-cartao' }, [
        el('h2', { text: 'Botão de saltar' }),
        el('p', { class: 'def-estado', text: 'Tamanho do botão ⬆️ Saltar nos jogos de Aventura 3D (Aventureiro, Extremo e Sempre a Correr). Fica guardado neste aparelho.' }),
        tamanhoGeral.el,
        el('div', { class: 'def-botoes' }, [btnPrevia, btnRepor])
      ]),
      el('section', { class: 'def-cartao' }, [
        el('h2', { text: 'Progresso' }),
        el('p', { class: 'def-estado', text: 'As estrelas ficam guardadas neste dispositivo. Este botão apaga só as estrelas de ' + (window.Perfis ? Perfis.atual().nome : 'quem está a jogar') + ' (o progresso de cada criança está no separador Crianças).' }),
        el('div', { class: 'def-botoes' }, [btnApagar])
      ])
    ]);

    // ----- Separadores -----
    const separadores = [
      { id: 'geral', nome: '⚙️ Geral', conteudo: () => geral },
      { id: 'criancas', nome: '👧 Crianças', conteudo: () => window.Perfis ? Perfis.painel() : el('p', { text: '' }) },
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
    ecra.replaceChildren(barra, zona, creditos);
    const ultimo = sessionStorage.getItem('definicoes:separador');
    abrir(separadores.some(s => s.id === ultimo) ? ultimo : 'geral');
  }

  window.Definicoes = { mostrar };
})();

/* Jogos para Crianças: navegação e menus.
 *
 * Cada jogo regista-se com App.registarJogo({ id, categoria, nome, icone, descricao, cor, iniciar(ecra) }).
 * Os jogos ainda não registados aparecem como "Em breve".
 */
(function () {
  'use strict';

  const CATEGORIAS = [
    { id: 'matematica', nome: 'Matemática', icone: '🔢', cor: 'azul', descricao: 'Contas e números' },
    { id: 'pintar', nome: 'Pintar', icone: '🎨', cor: 'rosa', descricao: 'Desenhos para colorir' },
    { id: 'puzzles', nome: 'Puzzles', icone: '🧩', cor: 'laranja', descricao: 'Junta as peças' },
    { id: 'portugues', nome: 'Português', icone: '📖', cor: 'verde', descricao: 'Letras e palavras' },
    { id: 'aventura', nome: 'Aventura', icone: '🗺️', cor: 'roxo', descricao: 'Caminhos em 2D e 3D' },
    { id: 'memoria', nome: 'Memória', icone: '🧠', cor: 'azul', descricao: 'Encontra os pares' },
    { id: 'ingles', nome: 'Inglês', icone: '🇬🇧', cor: 'rosa', descricao: 'Primeiras palavras' },
    { id: 'musica', nome: 'Música', icone: '🎵', cor: 'rosa', descricao: 'Tocar e ouvir' },
    { id: 'natureza', nome: 'Ciência e natureza', icone: '🌿', cor: 'verde', descricao: 'Animais e estações' }
  ];

  // Jogos planeados (aparecem como "Em breve" até serem registados)
  const PLANEADOS = [
    { id: 'contas', categoria: 'matematica', nome: 'Contas', icone: '➕', cor: 'roxo', descricao: 'Somas e subtrações' },
    { id: 'ordenar', categoria: 'matematica', nome: 'Ordenar', icone: '📶', cor: 'verde', descricao: 'Do menor ao maior' }
  ];

  const jogos = new Map();
  const extrasCategoria = {}; // opções extra mostradas no ecrã de uma categoria
  const extrasInicio = []; // peças extra no ecrã inicial (ex.: perfil da criança)
  const ecrasEspeciais = {}; // ecrãs com rota própria (ex.: #/perfis, #/autocolantes)

  const ecra = document.getElementById('ecra');
  const titulo = document.getElementById('titulo');
  const btnVoltar = document.getElementById('btn-voltar');
  const estadoOffline = document.getElementById('estado-offline');

  function el(tag, props, filhos) {
    const n = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (k === 'class') n.className = v;
        else if (k === 'text') n.textContent = v;
        else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
        else n.setAttribute(k, v);
      }
    }
    (filhos || []).forEach(f => f && n.appendChild(f));
    return n;
  }

  function cartao({ nome, icone, descricao, cor, ativo, aoTocar }) {
    return el('button', {
      class: 'cartao cor-' + (cor || 'azul'),
      'aria-disabled': ativo ? 'false' : 'true',
      onclick: ativo ? aoTocar : emBreve
    }, [
      ativo ? null : el('span', { class: 'etiqueta', text: 'Em breve' }),
      el('span', { class: 'icone', 'aria-hidden': 'true', text: icone }),
      el('span', { class: 'nome', text: nome }),
      descricao ? el('span', { class: 'descricao', text: descricao }) : null
    ]);
  }

  let avisoTimer;
  function emBreve() {
    mostrarAviso('Este jogo está quase pronto! 🚧');
  }

  function mostrarAviso(texto) {
    document.querySelectorAll('.aviso').forEach(a => a.remove());
    clearTimeout(avisoTimer);
    const a = el('div', { class: 'aviso', role: 'status', text: texto });
    document.body.appendChild(a);
    avisoTimer = setTimeout(() => a.remove(), 2200);
  }

  function limpar(novoTitulo, podeVoltar) {
    ecra.replaceChildren();
    document.querySelectorAll('.confetis, .aviso').forEach(n => n.remove());
    // reinicia a animação de entrada
    ecra.style.animation = 'none';
    void ecra.offsetWidth;
    ecra.style.animation = '';
    titulo.textContent = novoTitulo;
    btnVoltar.hidden = !podeVoltar;
    document.getElementById('btn-definicoes').hidden = podeVoltar;
  }

  function jogosDaCategoria(catId) {
    const lista = PLANEADOS.filter(p => p.categoria === catId).map(p => jogos.get(p.id) || p);
    for (const j of jogos.values()) {
      const aqui = j.categoria === catId || (j.tambem || []).includes(catId);
      if (aqui && !lista.some(x => x.id === j.id)) lista.push(j);
    }
    // jogos com "ordem" (ex.: Aventura, 2D ao lado do 3D) vêm primeiro, por essa ordem
    return lista.map((j, k) => [j, k]).sort((a, b) => (a[0].ordem || 999) - (b[0].ordem || 999) || a[1] - b[1]).map(x => x[0]);
  }

  // ===== Ecrãs =====
  function ecraInicio() {
    limpar('Vamos brincar!', false);
    extrasInicio.forEach(criar => { try { const n = criar(); if (n) ecra.appendChild(n); } catch (e) { console.warn(e); } });
    ecra.appendChild(el('p', { class: 'subtitulo', text: 'O que queres fazer hoje?' }));
    const grelha = el('div', { class: 'grelha' });
    CATEGORIAS.forEach(c => {
      const temJogos = jogosDaCategoria(c.id).length > 0;
      grelha.appendChild(cartao({
        ...c,
        ativo: temJogos,
        aoTocar: () => ir('#/' + c.id)
      }));
    });
    ecra.appendChild(grelha);
    ecra.appendChild(el('p', { class: 'versao', text: 'GameOn ' + (window.VERSAO_APP || '') + ' · ' + (window.CREDITOS_APP || '') }));
  }

  function ecraCategoria(catId) {
    const cat = CATEGORIAS.find(c => c.id === catId);
    if (!cat) return ecraInicio();
    limpar(cat.icone + ' ' + cat.nome, true);
    ecra.appendChild(el('p', { class: 'subtitulo', text: 'Escolhe um jogo:' }));
    if (extrasCategoria[catId]) ecra.appendChild(extrasCategoria[catId]());
    const grelha = el('div', { class: 'grelha grelha-' + catId });
    jogosDaCategoria(catId).forEach(j => {
      grelha.appendChild(cartao({
        ...j,
        ativo: jogos.has(j.id),
        aoTocar: () => ir('#/' + catId + '/' + j.id)
      }));
    });
    ecra.appendChild(grelha);
  }

  function ecraJogo(catId, jogoId) {
    const jogo = jogos.get(jogoId);
    if (!jogo) return ecraCategoria(catId);
    limpar(jogo.icone + ' ' + jogo.nome, true);
    const r = jogo.iniciar(ecra, { mostrarAviso, el, titulo: t => { titulo.textContent = t; } });
    if (typeof r === 'function') limpezaJogo = r;
  }

  // ===== Navegação (hash, funciona no GitHub Pages e offline) =====
  function ir(hash) {
    if (location.hash === hash) router();
    else location.hash = hash;
  }

  let limpezaJogo = null;

  function router() {
    if (limpezaJogo) { try { limpezaJogo(); } catch (e) { console.warn(e); } limpezaJogo = null; }
    const partes = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    // a Aventura 3D passou a estar dentro da Aventura (ligações antigas continuam a funcionar)
    if (partes[0] === 'aventura3d') { location.replace('#/' + ['aventura'].concat(partes.slice(1)).join('/')); return; }
    if (partes.length === 0) ecraInicio();
    else if (partes[0] === 'definicoes' && window.Definicoes) { limpar('⚙️ Definições', true); Definicoes.mostrar(ecra); }
    else if (ecrasEspeciais[partes[0]]) {
      const esp = ecrasEspeciais[partes[0]];
      limpar(esp.titulo, true);
      const r = esp.mostrar(ecra, partes.slice(1));
      if (typeof r === 'function') limpezaJogo = r;
    }
    else if (partes.length === 1) ecraCategoria(partes[0]);
    else ecraJogo(partes[0], partes[1]);
    window.scrollTo(0, 0); const ecraRolar = document.getElementById('ecra'); if (ecraRolar) ecraRolar.scrollTop = 0;
  }

  // Ecrãs "de passagem" (definições, perfis, caderneta): o botão Voltar regressa ao sítio de onde se veio
  let origemPassagem = null;
  const primeiraParte = h => (String(h).split('#')[1] || '').replace(/^\/?/, '').split('/')[0];
  const ehPassagem = p => p === 'definicoes' || !!ecrasEspeciais[p];
  window.addEventListener('hashchange', e => {
    const novo = primeiraParte(e.newURL), antigo = primeiraParte(e.oldURL);
    if (ehPassagem(novo) && !ehPassagem(antigo)) origemPassagem = '#' + (String(e.oldURL).split('#')[1] || '/');
    else if (!ehPassagem(novo)) origemPassagem = null;
  });

  btnVoltar.addEventListener('click', () => {
    const partes = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    if (partes.length && ehPassagem(partes[0]) && origemPassagem) { const o = origemPassagem; origemPassagem = null; return ir(o); }
    partes.pop();
    ir(partes.length ? '#/' + partes.join('/') : '#/');
  });

  // ===== Estado da ligação =====
  function atualizarLigacao() {
    estadoOffline.hidden = navigator.onLine;
  }
  window.addEventListener('online', atualizarLigacao);
  window.addEventListener('offline', atualizarLigacao);

  // ===== Service worker (modo offline) =====
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(err => console.warn('Service worker:', err));
    });
    // Quando um service worker novo assume o controlo, recarrega uma vez para usar a versão nova inteira
    let jaRecarregou = false;
    const recarregar = () => { if (!jaRecarregou) { jaRecarregou = true; location.reload(); } };
    const tinhaControlo = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinhaControlo) recarregar(); });
    navigator.serviceWorker.addEventListener('message', e => {
      if (e.data && e.data.tipo === 'atualizado' && e.data.versao && e.data.versao !== window.VERSAO_APP) recarregar();
    });
  }

  // ===== API pública para os jogos =====
  window.App = {
    registarJogo(jogo) {
      jogos.set(jogo.id, jogo);
    },
    // Uma categoria pode mostrar opções por cima da lista de jogos (ex.: tipo de letra no Português)
    registarExtraCategoria(catId, criar) {
      extrasCategoria[catId] = criar;
    },
    // Peças extra no topo do ecrã inicial
    registarExtraInicio(criar) {
      extrasInicio.push(criar);
    },
    // Ecrã com rota própria: #/<id>
    registarEcra(id, tituloEcra, mostrar) {
      ecrasEspeciais[id] = { titulo: tituloEcra, mostrar };
    },
    obterJogo(id) { return jogos.get(id) || PLANEADOS.find(p => p.id === id) || null; },
    categorias() { return CATEGORIAS.slice(); },
    mostrarAviso,
    el,
    ir
  };

  document.getElementById('btn-definicoes').addEventListener('click', () => ir('#/definicoes'));

  // ===== Som ligado / desligado =====
  const btnSom = document.getElementById('btn-som');
  window.addEventListener('som-mudou', () => atualizarSom());
  function atualizarSom() {
    const ligado = localStorage.getItem('som') !== 'off';
    btnSom.textContent = ligado ? '🔊' : '🔇';
    btnSom.setAttribute('aria-label', ligado ? 'Desligar som' : 'Ligar som');
  }
  btnSom.addEventListener('click', () => {
    localStorage.setItem('som', localStorage.getItem('som') === 'off' ? 'on' : 'off');
    atualizarSom();
    window.dispatchEvent(new Event('som-mudou'));
  });
  atualizarSom();

  window.addEventListener('hashchange', router);
  document.addEventListener('DOMContentLoaded', () => {
    atualizarLigacao();
    router();
  });
})();

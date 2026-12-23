/* Perfis das crianças: cada criança tem o seu avatar, as suas estrelas, os seus desenhos e o seu progresso.
 *
 * Como funciona (sem mexer nos jogos):
 *  - Os dados da criança que está a jogar ficam nas chaves de sempre do localStorage ("estrelas:*", "adapt:*").
 *    Ao trocar de criança, essas chaves são guardadas no perfil anterior e as da nova criança são postas no lugar.
 *    Assim todos os jogos (também os que ainda vão ser feitos) passam a ter progresso por criança.
 *  - O primeiro perfil fica com os dados que já existiam antes dos perfis (migração automática).
 *  - Cada perfil tem ainda um registo ("perfil-info:<id>") com o histórico de jogos, tempo, estrelas ganhas,
 *    autocolantes e troféus, usado pela caderneta e pelo painel do adulto (Definições > Crianças).
 *  - Perfis.adaptativo(chave, opções) dá aos jogos uma dificuldade que sobe e desce sozinha.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = window.Comum;

  const CHAVE_PERFIS = 'perfis';
  const PREFIXOS = ['estrelas:', 'adapt:', 'caminho:']; // chaves que pertencem à criança
  const MAX_HISTORICO = 400;

  const AVATARES = ['🦊', '🐼', '🐯', '🐸', '🦄', '🐶', '🐱', '🐵', '🐰', '🐻', '🐨', '🦁', '🐷', '🐙', '🦖', '🐧', '🦋', '🐢', '🚀', '⚽', '🌈', '🧚', '🤖', '🦸'];
  const CORES = ['azul', 'verde', 'laranja', 'rosa', 'roxo'];

  // ===== Guardar / ler =====
  function lerJSON(chave, omissao) {
    try { const v = JSON.parse(localStorage.getItem(chave)); return v == null ? omissao : v; } catch (e) { return omissao; }
  }
  function gravarJSON(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); return true; } catch (e) { console.warn('Perfis:', e); return false; }
  }
  const ehDaCrianca = k => PREFIXOS.some(p => k.startsWith(p));
  const chavesDaCrianca = () => Object.keys(localStorage).filter(ehDaCrianca);

  function novoId() { return 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36); }

  function somaEstrelas(dados) {
    return Object.entries(dados).filter(([k]) => k.startsWith('estrelas:')).reduce((s, [, v]) => s + (Number(v) || 0), 0);
  }

  // ===== Autocolantes e troféus =====
  const PAGINAS = [
    { nome: 'Animais', fundo: '#e7f8ef', itens: ['🐶', '🐱', '🐰', '🐻', '🐼', '🦊', '🐸', '🐵', '🦁', '🐯', '🐮', '🐷'] },
    { nome: 'Mar', fundo: '#e3f1ff', itens: ['🐠', '🐟', '🐡', '🐙', '🦀', '🐬', '🐳', '🦈', '🐢', '🦑', '🐚', '🪸'] },
    { nome: 'Doces e fruta', fundo: '#fff0e0', itens: ['🍎', '🍓', '🍌', '🍉', '🍒', '🍦', '🍩', '🧁', '🍪', '🍭', '🍫', '🎂'] },
    { nome: 'Espaço', fundo: '#ece6ff', itens: ['⭐', '🌙', '☀️', '🪐', '🚀', '🛸', '👽', '☄️', '🌍', '🌈', '🛰️', '🌟'] },
    { nome: 'Fantasia', fundo: '#ffe6f0', itens: ['🦄', '🐉', '🧚', '🧜', '🧙', '👑', '💎', '🏰', '🪄', '🦖', '🦕', '🐲'] }
  ];
  const TODOS = PAGINAS.flatMap(p => p.itens);
  // estrelas precisas para o autocolante número i (começa em 0): 3, 8, 13, 18, ...
  const limiar = i => 3 + i * 5;
  function numAutocolantes(estrelas) {
    if (estrelas < 3) return 0;
    return Math.min(TODOS.length, Math.floor((estrelas - 3) / 5) + 1);
  }

  // ===== Estado =====
  let estado = lerJSON(CHAVE_PERFIS, null);
  if (!estado || !Array.isArray(estado.lista) || !estado.lista.length) {
    // Primeira vez: cria o primeiro perfil com o progresso que já existia
    const id = novoId();
    const existentes = {};
    chavesDaCrianca().forEach(k => { existentes[k] = localStorage.getItem(k); });
    estado = { atual: id, lista: [{ id, nome: 'Eu', avatar: '🦊', cor: 'laranja', legado: true, criado: Date.now() }] };
    gravarJSON(CHAVE_PERFIS, estado);
    const info = infoVazia();
    info.estrelasGanhas = somaEstrelas(existentes); // as estrelas antigas também contam para os autocolantes
    info.autocolantesVistos = Math.floor(numAutocolantes(info.estrelasGanhas));
    gravarJSON('perfil-info:' + id, info);
  }
  if (!estado.lista.some(p => p.id === estado.atual)) estado.atual = estado.lista[0].id;
  // Se uma troca ficou a meio (app fechada), termina-a
  if (localStorage.getItem('perfil-dados:' + estado.atual)) repor(estado.atual);

  function infoVazia() {
    return { estrelasGanhas: 0, rondas: 0, historico: [], jogos: {}, dias: [], trofeus: {}, autocolantesVistos: 0, adapt: {} };
  }
  function lerInfo(id) { return Object.assign(infoVazia(), lerJSON('perfil-info:' + id, {})); }
  function gravarInfo(id, info) {
    if (!gravarJSON('perfil-info:' + id, info)) {
      // sem espaço: encurta o histórico e tenta outra vez
      info.historico = info.historico.slice(-100);
      gravarJSON('perfil-info:' + id, info);
    }
  }

  function perfilAtual() { return estado.lista.find(p => p.id === estado.atual); }
  function guardarEstado() { gravarJSON(CHAVE_PERFIS, estado); }

  // Dados (estrelas, dificuldade) de um perfil: os do perfil ativo estão nas chaves normais
  function dadosDe(id) {
    if (id === estado.atual) {
      const d = {};
      chavesDaCrianca().forEach(k => { d[k] = localStorage.getItem(k); });
      return d;
    }
    return lerJSON('perfil-dados:' + id, {});
  }

  function repor(id) {
    chavesDaCrianca().forEach(k => localStorage.removeItem(k));
    const dados = lerJSON('perfil-dados:' + id, {});
    Object.entries(dados).forEach(([k, v]) => { try { localStorage.setItem(k, v); } catch (e) { /* sem espaço */ } });
    localStorage.removeItem('perfil-dados:' + id);
  }

  function trocar(id) {
    if (id === estado.atual || !estado.lista.some(p => p.id === id)) return;
    terminarSessao();
    gravarJSON('perfil-dados:' + estado.atual, dadosDe(estado.atual));
    estado.atual = id;
    guardarEstado();
    repor(id);
    window.dispatchEvent(new Event('perfil-mudou'));
  }

  function criar({ nome, avatar, cor }) {
    const p = { id: novoId(), nome: (nome || '').trim() || 'Criança', avatar: avatar || AVATARES[estado.lista.length % AVATARES.length], cor: cor || CORES[estado.lista.length % CORES.length], criado: Date.now() };
    estado.lista.push(p);
    guardarEstado();
    gravarJSON('perfil-dados:' + p.id, {});
    gravarInfo(p.id, infoVazia());
    return p;
  }

  function editar(id, mudancas) {
    const p = estado.lista.find(x => x.id === id);
    if (!p) return;
    if (mudancas.nome != null) p.nome = mudancas.nome.trim() || p.nome;
    if (mudancas.avatar) p.avatar = mudancas.avatar;
    if (mudancas.cor) p.cor = mudancas.cor;
    guardarEstado();
  }

  // Apaga as estrelas, a caderneta e o progresso de uma criança (os desenhos ficam)
  function limparProgresso(id) {
    if (!estado.lista.some(p => p.id === id)) return;
    if (id === estado.atual) {
      terminarSessao();
      chavesDaCrianca().forEach(k => localStorage.removeItem(k));
    } else gravarJSON('perfil-dados:' + id, {});
    gravarInfo(id, infoVazia());
  }

  function apagar(id) {
    if (estado.lista.length <= 1) return false;
    if (id === estado.atual) trocar(estado.lista.find(p => p.id !== id).id);
    estado.lista = estado.lista.filter(p => p.id !== id);
    guardarEstado();
    localStorage.removeItem('perfil-dados:' + id);
    localStorage.removeItem('perfil-info:' + id);
    apagarFotoPerfil(id);
    apagarDesenhos(id);
    return true;
  }

  // Desenhos (IndexedDB "gameon-pintar"): o primeiro perfil usa as chaves antigas, os outros um prefixo
  function prefixoDados(id) {
    const p = estado.lista.find(x => x.id === (id || estado.atual));
    return !p || p.legado ? '' : 'perfil:' + p.id + ':';
  }
  function apagarDesenhos(id) {
    const prefixo = 'perfil:' + id + ':';
    try {
      const pedido = indexedDB.open('gameon-pintar', 1);
      pedido.onsuccess = () => {
        const bd = pedido.result;
        if (!bd.objectStoreNames.length) return bd.close();
        const tx = bd.transaction(bd.objectStoreNames[0], 'readwrite');
        const st = tx.objectStore(bd.objectStoreNames[0]);
        const r = st.getAllKeys();
        r.onsuccess = () => r.result.filter(k => String(k).startsWith(prefixo)).forEach(k => st.delete(k));
        tx.oncomplete = () => bd.close();
      };
    } catch (e) { /* sem IndexedDB */ }
  }

  // ===== Registo do que a criança joga =====
  function hoje() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function jogoDaChave(chave) { return String(chave).split(':')[0]; }
  function maxDaChave(chave) { return /^(guiada|numeros):/.test(String(chave)) ? 5 : 3; }

  function registarResultado(chave, estrelas) {
    estrelas = Math.max(0, Number(estrelas) || 0);
    const id = estado.atual;
    const info = lerInfo(id);
    const antes = info.estrelasGanhas;
    info.estrelasGanhas += estrelas;
    info.rondas++;
    info.historico.push({ c: String(chave), e: estrelas, m: maxDaChave(chave), t: Date.now() });
    if (info.historico.length > MAX_HISTORICO) info.historico = info.historico.slice(-MAX_HISTORICO);
    const j = jogoDaChave(chave);
    const reg = info.jogos[j] || (info.jogos[j] = { vezes: 0, segundos: 0, rondas: 0, ultima: 0 });
    reg.rondas = (reg.rondas || 0) + 1;
    reg.ultima = Date.now();
    marcarDia(info);
    const novosTrofeus = verificarTrofeus(info, estrelas, maxDaChave(chave));
    gravarInfo(id, info);
    const novos = Math.floor(numAutocolantes(info.estrelasGanhas)) - Math.floor(numAutocolantes(antes));
    if (novos > 0 || novosTrofeus.length) setTimeout(() => anunciarPremio(info, novos, novosTrofeus), 900);
  }

  function marcarDia(info) {
    const d = hoje();
    if (!info.dias.includes(d)) { info.dias.push(d); if (info.dias.length > 90) info.dias = info.dias.slice(-90); }
  }

  // Tempo de jogo: conta o tempo em cada ecrã de jogo (#/categoria/jogo)
  let sessao = null; // { jogo, inicio }
  function jogoDaRota() {
    const partes = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    if (partes.length < 2 || !App.obterJogo(partes[1])) return null;
    return partes[1];
  }
  function terminarSessao() {
    if (!sessao) return;
    const seg = Math.round((Date.now() - sessao.inicio) / 1000);
    const s = sessao;
    sessao = null;
    if (seg < 3) return;
    const info = lerInfo(s.perfil);
    const reg = info.jogos[s.jogo] || (info.jogos[s.jogo] = { vezes: 0, segundos: 0, rondas: 0, ultima: 0 });
    reg.segundos += Math.min(seg, 3 * 3600);
    reg.ultima = Date.now();
    gravarInfo(s.perfil, info);
  }
  function comecarSessao() {
    const jogo = jogoDaRota();
    if (sessao && sessao.jogo === jogo) return;
    terminarSessao();
    if (!jogo) return;
    sessao = { jogo, inicio: Date.now(), perfil: estado.atual };
    const info = lerInfo(estado.atual);
    const reg = info.jogos[jogo] || (info.jogos[jogo] = { vezes: 0, segundos: 0, rondas: 0, ultima: 0 });
    reg.vezes++;
    reg.ultima = Date.now();
    marcarDia(info);
    gravarInfo(estado.atual, info);
  }
  window.addEventListener('hashchange', comecarSessao);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) terminarSessao();
    else if (jogoDaRota() && !sessao) { sessao = { jogo: jogoDaRota(), inicio: Date.now(), perfil: estado.atual }; }
  });
  window.addEventListener('pagehide', terminarSessao);

  // Todos os jogos guardam o resultado com Comum.guardar: também fica no registo da criança
  if (C && C.guardar) {
    const guardarOriginal = C.guardar;
    C.guardar = function (chave, estrelas) {
      guardarOriginal.apply(this, arguments);
      try { registarResultado(chave, estrelas); } catch (e) { console.warn(e); }
    };
  }

  // ===== Dificuldade que se ajusta sozinha =====
  // const d = Perfis.adaptativo('contas', { min: 1, max: 4 });
  // d.nivel -> nível atual; d.registar(true/false) depois de cada resposta (devolve o nível novo).
  // Sobe ao fim de `subir` respostas certas seguidas, desce ao fim de `descer` erradas seguidas.
  function adaptativo(chave, opcoes) {
    const o = Object.assign({ min: 1, max: 5, inicial: null, subir: 4, descer: 2 }, opcoes || {});
    const k = 'adapt:' + chave;
    let s = lerJSON(k, null);
    if (!s || typeof s.nivel !== 'number') s = { nivel: o.inicial != null ? o.inicial : o.min, certos: 0, erros: 0, seguidos: 0 };
    s.nivel = Math.min(o.max, Math.max(o.min, s.nivel));
    return {
      get nivel() { return s.nivel; },
      registar(certo) {
        if (certo) { s.certos++; s.seguidos = s.seguidos > 0 ? s.seguidos + 1 : 1; }
        else { s.erros++; s.seguidos = s.seguidos < 0 ? s.seguidos - 1 : -1; }
        let mudou = 0;
        if (s.seguidos >= o.subir && s.nivel < o.max) { s.nivel++; s.seguidos = 0; mudou = 1; }
        else if (-s.seguidos >= o.descer && s.nivel > o.min) { s.nivel--; s.seguidos = 0; mudou = -1; }
        gravarJSON(k, s);
        // resumo para o painel do adulto
        const info = lerInfo(estado.atual);
        const a = info.adapt[chave] || (info.adapt[chave] = { certos: 0, erros: 0, nivel: s.nivel, max: o.max });
        if (certo) a.certos++; else a.erros++;
        a.nivel = s.nivel; a.max = o.max; a.t = Date.now();
        gravarInfo(estado.atual, info);
        return { nivel: s.nivel, mudou };
      }
    };
  }

  const TROFEUS = [
    { id: 'primeira', icone: '🎉', nome: 'Primeiro jogo', texto: 'Acabaste o primeiro jogo', ok: i => i.rondas >= 1 },
    { id: 'tres', icone: '🌟', nome: 'Perfeito', texto: 'Ganhaste todas as estrelas num jogo', ok: (i, ult) => ult && ult.perfeito },
    { id: 'dez', icone: '🏅', nome: '10 jogos', texto: 'Acabaste 10 jogos', ok: i => i.rondas >= 10 },
    { id: 'cinquenta', icone: '🏆', nome: '50 jogos', texto: 'Acabaste 50 jogos', ok: i => i.rondas >= 50 },
    { id: 'cem-estrelas', icone: '💯', nome: '100 estrelas', texto: 'Juntaste 100 estrelas', ok: i => i.estrelasGanhas >= 100 },
    { id: 'tres-dias', icone: '📅', nome: '3 dias', texto: 'Jogaste em 3 dias diferentes', ok: i => i.dias.length >= 3 },
    { id: 'sete-dias', icone: '🗓️', nome: '7 dias', texto: 'Jogaste em 7 dias diferentes', ok: i => i.dias.length >= 7 },
    { id: 'explorador', icone: '🧭', nome: 'Explorador', texto: 'Jogaste jogos de 4 áreas', ok: i => categoriasJogadas(i).size >= 4 },
    { id: 'matematica', icone: '🔢', nome: 'Matemático', texto: '10 jogos de Matemática', ok: i => rondasCategoria(i, 'matematica') >= 10 },
    { id: 'portugues', icone: '📖', nome: 'Leitor', texto: '10 jogos de Português', ok: i => rondasCategoria(i, 'portugues') >= 10 },
    { id: 'puzzles', icone: '🧩', nome: 'Mestre dos puzzles', texto: '10 puzzles acabados', ok: i => rondasCategoria(i, 'puzzles') >= 10 },
    { id: 'artista', icone: '🎨', nome: 'Artista', texto: '5 pinturas guiadas', ok: i => rondasCategoria(i, 'pintar') >= 5 },
    { id: 'caderneta', icone: '📒', nome: 'Caderneta cheia', texto: 'Juntaste todos os autocolantes', ok: i => numAutocolantes(i.estrelasGanhas) >= TODOS.length }
  ];
  function categoriaDoJogo(jogoId) {
    const j = App.obterJogo(jogoId);
    return j ? j.categoria : (['guiada', 'colorir', 'numeros'].includes(jogoId) ? 'pintar' : null);
  }
  function categoriasJogadas(info) {
    const s = new Set();
    Object.keys(info.jogos).forEach(j => { const c = categoriaDoJogo(j); if (c) s.add(c); });
    return s;
  }
  function rondasCategoria(info, cat) {
    return info.historico.filter(h => categoriaDoJogo(jogoDaChave(h.c)) === cat).length;
  }
  function verificarTrofeus(info, estrelas, max) {
    const ult = { perfeito: estrelas >= max };
    const novos = [];
    TROFEUS.forEach(t => {
      if (!info.trofeus[t.id] && t.ok(info, ult)) { info.trofeus[t.id] = Date.now(); novos.push(t); }
    });
    return novos;
  }

  // Aviso grande: "Ganhaste um autocolante novo!"
  function anunciarPremio(info, novos, trofeus) {
    document.querySelectorAll('.premio-novo').forEach(n => n.remove());
    const n = Math.floor(numAutocolantes(info.estrelasGanhas));
    const itens = [];
    for (let i = n - novos; i < n; i++) itens.push(TODOS[i]);
    trofeus.forEach(t => itens.push(t.icone));
    const texto = novos > 0 && trofeus.length ? 'Autocolante e troféu novos!'
      : novos > 1 ? 'Ganhaste ' + novos + ' autocolantes novos!'
        : novos === 1 ? 'Ganhaste um autocolante novo!'
          : trofeus.length > 1 ? 'Ganhaste troféus novos!' : 'Troféu: ' + trofeus[0].nome + '!';
    const caixa = el('button', { class: 'premio-novo', 'aria-live': 'polite', onclick: () => { caixa.remove(); abrirCadernetaPorCima(); } }, [
      el('span', { class: 'premio-itens', 'aria-hidden': 'true', text: itens.join(' ') }),
      el('span', { class: 'premio-texto', text: texto }),
      el('span', { class: 'premio-ver', text: 'Toca para ver a caderneta 📒' })
    ]);
    document.body.appendChild(caixa);
    if (C) C.som('certo');
    setTimeout(() => caixa.remove(), 5000);
  }
  window.addEventListener('hashchange', () => setTimeout(() => {
    // o aviso desaparece quando se muda de ecrã
    document.querySelectorAll('.premio-novo').forEach(n => n.remove());
  }, 0));

  // ===== Ecrãs =====
  // ===== Foto da criança como avatar =====
  const chaveFoto = id => 'perfil-foto:' + id;
  const fotoDe = id => { try { return localStorage.getItem(chaveFoto(id)) || ''; } catch (e) { return ''; } };
  const imgFoto = url => el('img', { class: 'foto-perfil', src: url, alt: '', draggable: 'false' });
  // abre a câmara (frontal) ou a galeria, recorta um quadrado pequeno e guarda-o
  function tirarFotoPerfil(id) {
    return new Promise((ok, falha) => {
      const entrada = el('input', { type: 'file', accept: 'image/*', capture: 'user', hidden: '' });
      entrada.addEventListener('change', () => {
        const f = entrada.files && entrada.files[0];
        entrada.remove();
        if (!f) { falha(); return; }
        const urlTemp = URL.createObjectURL(f);
        const img = new Image();
        img.onload = () => {
          const w = img.naturalWidth, h = img.naturalHeight, lado = Math.round(Math.min(w, h) * 0.8);
          const tela = document.createElement('canvas');
          tela.width = tela.height = 240;
          tela.getContext('2d').drawImage(img, (w - lado) / 2, Math.max(0, (h - lado) * 0.4), lado, lado, 0, 0, 240, 240);
          URL.revokeObjectURL(urlTemp);
          try { localStorage.setItem(chaveFoto(id), tela.toDataURL('image/jpeg', 0.82)); ok(); }
          catch (e) { App.mostrarAviso('Não há espaço para guardar a fotografia.'); falha(); }
        };
        img.onerror = () => { URL.revokeObjectURL(urlTemp); App.mostrarAviso('Não foi possível usar a fotografia.'); falha(); };
        img.src = urlTemp;
      });
      document.body.appendChild(entrada);
      entrada.click();
    });
  }
  function apagarFotoPerfil(id) { try { localStorage.removeItem(chaveFoto(id)); } catch (e) { /* ok */ } }

  function avatarEl(p, classe) {
    const foto = fotoDe(p.id);
    return el('span', { class: 'avatar cor-' + (p.cor || 'azul') + ' ' + (classe || '') + (foto ? ' com-foto' : ''), 'aria-hidden': 'true' },
      [foto ? imgFoto(foto) : document.createTextNode(p.avatar)]);
  }

  // Ecrã inicial: "Olá, Maria!" + caderneta
  App.registarExtraInicio(() => {
    const p = perfilAtual();
    const info = lerInfo(p.id);
    const n = Math.floor(numAutocolantes(info.estrelasGanhas));
    return el('div', { class: 'barra-perfil' }, [
      el('button', { class: 'chip-perfil', 'aria-label': 'Quem está a jogar: ' + p.nome + '. Toca para trocar.', onclick: () => App.ir('#/perfis') }, [
        avatarEl(p),
        el('span', { class: 'chip-texto' }, [
          el('span', { class: 'chip-ola', text: 'Olá,' }),
          el('span', { class: 'chip-nome', text: p.nome + '!' })
        ]),
        estado.lista.length > 1 ? el('span', { class: 'chip-trocar', 'aria-hidden': 'true', text: '🔄' }) : null
      ]),
      el('button', { class: 'chip-perfil chip-caderneta', onclick: () => App.ir('#/autocolantes') }, [
        el('span', { class: 'chip-icone', 'aria-hidden': 'true', text: '📒' }),
        el('span', { class: 'chip-texto' }, [
          el('span', { class: 'chip-ola', text: '⭐ ' + info.estrelasGanhas }),
          el('span', { class: 'chip-nome', text: n + (n === 1 ? ' autocolante' : ' autocolantes') })
        ])
      ])
    ]);
  });

  // Quem vai jogar?
  App.registarEcra('perfis', '👋 Quem vai jogar?', ecra => {
    ecra.appendChild(el('p', { class: 'subtitulo', text: 'Toca no teu nome:' }));
    const grelha = el('div', { class: 'grelha grelha-perfis' });
    estado.lista.forEach(p => {
      const info = lerInfo(p.id);
      grelha.appendChild(el('button', {
        class: 'cartao cartao-perfil cor-' + p.cor + (p.id === estado.atual ? ' atual' : ''),
        onclick: () => {
          if (C) C.som('toque');
          trocar(p.id);
          sessionStorage.setItem('perfil:escolhido', '1');
          App.ir('#/');
        }
      }, [
        fotoDe(p.id) ? el('span', { class: 'icone icone-foto', 'aria-hidden': 'true' }, [imgFoto(fotoDe(p.id))]) : el('span', { class: 'icone', 'aria-hidden': 'true', text: p.avatar }),
        el('span', { class: 'nome', text: p.nome }),
        el('span', { class: 'descricao', text: '⭐ ' + info.estrelasGanhas })
      ]));
    });
    ecra.appendChild(grelha);
    ecra.appendChild(el('p', { class: 'perfis-dica', text: 'Os adultos podem juntar mais crianças em ⚙️ Definições › Crianças.' }));
    ecra.appendChild(el('div', { class: 'def-botoes centro' }, [
      el('button', { class: 'btn-grande cor-azul', text: '➕ Nova criança', onclick: () => { sessionStorage.setItem('definicoes:separador', 'criancas'); App.ir('#/definicoes'); } })
    ]));
  });

  // Caderneta de autocolantes e troféus
  App.registarEcra('autocolantes', '📒 A minha caderneta', ecra => montarCaderneta(ecra));

  // Caderneta por cima do jogo (o jogo fica exatamente como estava por baixo)
  function abrirCadernetaPorCima() {
    document.querySelectorAll('.caderneta-por-cima').forEach(n => n.remove());
    const conteudo = el('div', { class: 'ecra' });
    const fechar = () => { camada.remove(); document.removeEventListener('keydown', tecla); };
    const tecla = e => { if (e.key === 'Escape') fechar(); };
    const camada = el('div', { class: 'caderneta-por-cima', role: 'dialog', 'aria-label': 'A minha caderneta' }, [
      el('header', { class: 'topbar' }, [
        el('button', { class: 'btn-voltar', 'aria-label': 'Voltar ao jogo', onclick: fechar }, [el('span', { 'aria-hidden': 'true', text: '⬅' })]),
        el('h1', { class: 'titulo', text: '📒 A minha caderneta' })
      ]),
      conteudo,
      el('div', { class: 'def-botoes centro caderneta-voltar' }, [
        el('button', { class: 'btn-grande cor-verde', text: '🎮 Voltar ao jogo', onclick: fechar })
      ])
    ]);
    montarCaderneta(conteudo);
    document.body.appendChild(camada);
    document.addEventListener('keydown', tecla);
    window.addEventListener('hashchange', fechar, { once: true });
  }

  function montarCaderneta(ecra) {
    const p = perfilAtual();
    const info = lerInfo(p.id);
    const n = Math.floor(numAutocolantes(info.estrelasGanhas));
    const vistos = info.autocolantesVistos || 0;
    info.autocolantesVistos = n;
    gravarInfo(p.id, info);

    const proximo = n < TODOS.length ? limiar(n) - info.estrelasGanhas : 0;
    const anterior = n > 0 ? limiar(n - 1) : 0;
    const frac = n < TODOS.length ? (info.estrelasGanhas - anterior) / (limiar(n) - anterior) : 1;
    ecra.appendChild(el('div', { class: 'caderneta-topo' }, [
      avatarEl(p, 'grande'),
      el('div', { class: 'caderneta-resumo' }, [
        el('p', { class: 'caderneta-nome', text: p.nome + ': ⭐ ' + info.estrelasGanhas + ' estrelas' }),
        el('div', { class: 'caderneta-barra', 'aria-hidden': 'true' }, [el('i', { style: 'width:' + Math.round(Math.max(0, Math.min(1, frac)) * 100) + '%' })]),
        el('p', { class: 'caderneta-falta', text: proximo > 0 ? 'Faltam ' + proximo + ' ⭐ para o próximo autocolante.' : 'Tens a caderneta completa! 🎉' })
      ])
    ]));

    let i = 0;
    PAGINAS.forEach(pg => {
      const grelha = el('div', { class: 'caderneta-grelha' });
      pg.itens.forEach(item => {
        const tem = i < n;
        const novo = tem && i >= vistos;
        grelha.appendChild(el('div', {
          class: 'autocolante' + (tem ? ' tem' : '') + (novo ? ' novo' : ''),
          'aria-label': tem ? 'Autocolante ' + item : 'Por desbloquear: ' + limiar(i) + ' estrelas'
        }, [
          el('span', { class: 'autocolante-img', text: tem ? item : '?' }),
          tem ? null : el('span', { class: 'autocolante-preco', text: '⭐' + limiar(i) })
        ]));
        i++;
      });
      ecra.appendChild(el('section', { class: 'caderneta-pagina', style: 'background:' + pg.fundo }, [el('h2', { text: pg.nome }), grelha]));
    });

    const grelhaT = el('div', { class: 'caderneta-grelha trofeus' });
    TROFEUS.forEach(t => {
      const tem = !!info.trofeus[t.id];
      grelhaT.appendChild(el('div', { class: 'trofeu' + (tem ? ' tem' : '') }, [
        el('span', { class: 'autocolante-img', 'aria-hidden': 'true', text: tem ? t.icone : '🔒' }),
        el('span', { class: 'trofeu-nome', text: t.nome }),
        el('span', { class: 'trofeu-texto', text: t.texto })
      ]));
    });
    ecra.appendChild(el('section', { class: 'caderneta-pagina', style: 'background:#fff7cc' }, [el('h2', { text: '🏆 Troféus' }), grelhaT]));
    if (n > vistos && C) C.confetis(50);
  }

  // ===== Painel do adulto (Definições > Crianças) =====
  const pl = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
  function formatarTempo(seg) {
    if (seg < 60) return seg + ' s';
    const m = Math.round(seg / 60);
    return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
  }
  function formatarData(t) {
    if (!t) return '—';
    const d = new Date(t), agora = new Date();
    const mesmoDia = d.toDateString() === agora.toDateString();
    const ontem = new Date(agora.getTime() - 864e5).toDateString() === d.toDateString();
    const hora = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    return mesmoDia ? 'hoje, ' + hora : ontem ? 'ontem, ' + hora : d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' });
  }
  function nomeJogo(jogoId) {
    const j = App.obterJogo(jogoId);
    if (j) return j.icone + ' ' + j.nome;
    if (jogoId === 'guiada') return '🖼️ Pintura guiada';
    return jogoId;
  }
  function nomeNivel(chave) {
    const partes = String(chave).split(':');
    const nivel = partes.slice(1).join(' ').replace(/-/g, ' ');
    return nomeJogo(partes[0]) + (nivel ? ' · ' + nivel : '');
  }

  // Análise: níveis com resultados fracos (precisa de ajuda) e fortes
  function analisar(info) {
    const porNivel = {};
    info.historico.forEach(h => { (porNivel[h.c] || (porNivel[h.c] = [])).push(h); });
    const linhas = Object.entries(porNivel).map(([c, hs]) => {
      const ult = hs.slice(-5);
      const media = ult.reduce((s, h) => s + h.e / (h.m || 3), 0) / ult.length;
      return { c, vezes: hs.length, media, ultima: hs[hs.length - 1].t };
    });
    Object.entries(info.adapt || {}).forEach(([c, a]) => {
      const total = a.certos + a.erros;
      if (total >= 5) linhas.push({ c: c + ':à tua medida', vezes: total, media: a.certos / total, ultima: a.t, adapt: a });
    });
    return {
      dificil: linhas.filter(l => l.vezes >= 2 && l.media < 0.6).sort((a, b) => a.media - b.media).slice(0, 6),
      bem: linhas.filter(l => l.vezes >= 2 && l.media >= 0.9).sort((a, b) => b.vezes - a.vezes).slice(0, 6)
    };
  }

  function painel() {
    const raiz = el('div', { class: 'definicoes painel-criancas' });
    function desenhar() {
      raiz.replaceChildren();
      estado.lista.forEach(p => raiz.appendChild(cartaoCrianca(p)));
      raiz.appendChild(el('section', { class: 'def-cartao' }, [
        el('h2', { text: 'Juntar uma criança' }),
        el('p', { class: 'def-estado', text: 'Cada criança tem as suas estrelas, desenhos, autocolantes e progresso.' }),
        el('div', { class: 'def-botoes' }, [el('button', {
          class: 'btn-grande cor-verde', text: '➕ Nova criança',
          onclick: () => { const p = criar({ nome: 'Criança ' + (estado.lista.length + 1) }); abertos.add(p.id); editando = p.id; desenhar(); }
        })])
      ]));
    }
    const abertos = new Set([estado.atual]);
    let editando = null;

    function cartaoCrianca(p) {
      const info = lerInfo(p.id);
      const dados = dadosDe(p.id);
      const tempo = Object.values(info.jogos).reduce((s, j) => s + (j.segundos || 0), 0);
      const ultima = Math.max(0, ...Object.values(info.jogos).map(j => j.ultima || 0));
      const ativo = p.id === estado.atual;
      const sec = el('section', { class: 'def-cartao cartao-crianca' });

      const cab = el('div', { class: 'crianca-cab' }, [
        avatarEl(p, 'grande'),
        el('div', { class: 'crianca-titulo' }, [
          el('h2', { text: p.nome + (ativo ? ' (a jogar)' : '') }),
          el('p', { class: 'def-estado', text: '⭐ ' + pl(info.estrelasGanhas, 'estrela ganha', 'estrelas ganhas') + ' · ' + pl(info.rondas, 'jogo acabado', 'jogos acabados') + ' · ' + formatarTempo(tempo) + ' a jogar · última vez: ' + formatarData(ultima) })
        ])
      ]);
      sec.appendChild(cab);

      const botoes = el('div', { class: 'def-botoes' });
      if (!ativo) botoes.appendChild(el('button', { class: 'btn-grande cor-azul', text: '▶️ Passar a jogar', onclick: () => { trocar(p.id); desenhar(); } }));
      botoes.appendChild(el('button', { class: 'btn-grande cor-roxo', text: editando === p.id ? '✖️ Fechar' : '✏️ Nome e avatar', onclick: () => { editando = editando === p.id ? null : p.id; desenhar(); } }));
      botoes.appendChild(el('button', { class: 'btn-grande cor-laranja', text: abertos.has(p.id) ? '📊 Esconder progresso' : '📊 Ver progresso', onclick: () => { abertos.has(p.id) ? abertos.delete(p.id) : abertos.add(p.id); desenhar(); } }));
      const btnLimpar = el('button', { class: 'btn-grande cor-rosa', text: '🧹 Apagar estrelas e progresso' });
      let confLimpar = null;
      btnLimpar.addEventListener('click', () => {
        if (!confLimpar) {
          btnLimpar.textContent = 'Apaga estrelas, autocolantes e progresso de ' + p.nome + '. Toca outra vez';
          confLimpar = setTimeout(() => { confLimpar = null; btnLimpar.textContent = '🧹 Apagar estrelas e progresso'; }, 4000);
          return;
        }
        clearTimeout(confLimpar);
        limparProgresso(p.id);
        desenhar();
        App.mostrarAviso('Progresso de ' + p.nome + ' apagado');
      });
      botoes.appendChild(btnLimpar);
      sec.appendChild(botoes);

      if (editando === p.id) sec.appendChild(editor(p));
      if (abertos.has(p.id)) sec.appendChild(progresso(p, info, dados));
      return sec;
    }

    function editor(p) {
      const caixa = el('div', { class: 'crianca-editor' });
      const nome = el('input', { class: 'campo-nome', type: 'text', maxlength: '20', value: p.nome, 'aria-label': 'Nome', autocomplete: 'off' });
      nome.addEventListener('change', () => { editar(p.id, { nome: nome.value }); desenhar(); });
      nome.addEventListener('keydown', e => { if (e.key === 'Enter') nome.blur(); });
      caixa.appendChild(el('label', { class: 'campo' }, [el('span', { text: 'Nome' }), nome]));
      const av = el('div', { class: 'escolha-avatar', role: 'group', 'aria-label': 'Avatar' });
      const foto = fotoDe(p.id);
      // a foto é mais uma opção de avatar: escolher um boneco tira a foto
      AVATARES.forEach(a => av.appendChild(el('button', { class: 'opcao-avatar' + (!foto && a === p.avatar ? ' escolhido' : ''), text: a, 'aria-label': 'Avatar ' + a, onclick: () => { apagarFotoPerfil(p.id); editar(p.id, { avatar: a }); desenhar(); } })));
      av.appendChild(el('button', {
        class: 'opcao-avatar opcao-foto' + (foto ? ' escolhido com-foto' : ''), 'aria-label': foto ? 'Tirar outra foto' : 'Tirar uma foto',
        onclick: () => tirarFotoPerfil(p.id).then(() => { if (C) C.som('certo'); App.mostrarAviso('Foto de ' + p.nome + ' guardada! 📷'); desenhar(); }, () => { /* cancelou */ })
      }, [foto ? imgFoto(foto) : document.createTextNode('📷')]));
      caixa.appendChild(av);
      const cores = el('div', { class: 'escolha-avatar', role: 'group', 'aria-label': 'Cor' });
      CORES.forEach(c => cores.appendChild(el('button', { class: 'opcao-cor cor-' + c + (c === p.cor ? ' escolhido' : ''), 'aria-label': 'Cor ' + c, onclick: () => { editar(p.id, { cor: c }); desenhar(); } })));
      caixa.appendChild(cores);
      if (estado.lista.length > 1) {
        const btn = el('button', { class: 'btn-grande cor-rosa', text: '🗑️ Apagar ' + p.nome });
        let conf = null;
        btn.addEventListener('click', () => {
          if (!conf) { btn.textContent = 'Apaga tudo de ' + p.nome + '. Toca outra vez'; conf = setTimeout(() => { conf = null; btn.textContent = '🗑️ Apagar ' + p.nome; }, 4000); return; }
          clearTimeout(conf);
          apagar(p.id);
          editando = null;
          desenhar();
        });
        caixa.appendChild(el('div', { class: 'def-botoes' }, [btn]));
      }
      return caixa;
    }

    function progresso(p, info, dados) {
      const caixa = el('div', { class: 'crianca-progresso' });
      const a = analisar(info);
      const lista = (itens, vazio) => itens.length
        ? el('ul', { class: 'lista-niveis' }, itens.map(l => el('li', {}, [
          el('span', { text: nomeNivel(l.c) }),
          el('span', { class: 'nivel-nota', text: Math.round(l.media * 100) + '% · ' + l.vezes + 'x' })
        ])))
        : el('p', { class: 'def-estado vazio', text: vazio });

      caixa.appendChild(el('h3', { text: '🤔 Onde tem mais dificuldade' }));
      caixa.appendChild(lista(a.dificil, 'Ainda nada a assinalar. Aparece aqui quando um jogo corre mal 2 ou mais vezes.'));
      caixa.appendChild(el('h3', { text: '💪 O que já faz muito bem' }));
      caixa.appendChild(lista(a.bem, 'Ainda nada. Aparece aqui quando um jogo corre muito bem 2 ou mais vezes.'));

      // O que jogou
      caixa.appendChild(el('h3', { text: '🎮 O que jogou' }));
      const jogos = Object.entries(info.jogos).sort((x, y) => (y[1].ultima || 0) - (x[1].ultima || 0));
      if (!jogos.length) caixa.appendChild(el('p', { class: 'def-estado vazio', text: 'Ainda não jogou nada neste perfil.' }));
      else {
        const tabela = el('table', { class: 'tabela-jogos' }, [
          el('thead', {}, [el('tr', {}, ['Jogo', 'Vezes', 'Acabados', 'Tempo', 'Última vez'].map(t => el('th', { text: t })))])
        ]);
        const corpo = el('tbody');
        jogos.forEach(([id, j]) => corpo.appendChild(el('tr', {}, [
          el('td', { text: nomeJogo(id) }),
          el('td', { text: String(j.vezes || 0) }),
          el('td', { text: String(j.rondas || 0) }),
          el('td', { text: formatarTempo(j.segundos || 0) }),
          el('td', { text: formatarData(j.ultima) })
        ])));
        tabela.appendChild(corpo);
        caixa.appendChild(el('div', { class: 'tabela-rolar' }, [tabela]));
      }

      // Melhores estrelas por nível
      const est = Object.entries(dados).filter(([k]) => k.startsWith('estrelas:')).map(([k, v]) => [k.slice(9), Number(v) || 0]).sort();
      if (est.length) {
        caixa.appendChild(el('h3', { text: '⭐ Melhor resultado em cada nível' }));
        caixa.appendChild(el('ul', { class: 'lista-niveis' }, est.map(([k, v]) => el('li', {}, [
          el('span', { text: nomeNivel(k) }),
          el('span', { class: 'nivel-nota', text: C ? C.textoEstrelas(v, maxDaChave(k)) : String(v) })
        ]))));
      }

      // Histórico recente
      const recentes = info.historico.slice(-12).reverse();
      if (recentes.length) {
        caixa.appendChild(el('h3', { text: '🕒 Últimos jogos acabados' }));
        caixa.appendChild(el('ul', { class: 'lista-niveis' }, recentes.map(h => el('li', {}, [
          el('span', { text: nomeNivel(h.c) }),
          el('span', { class: 'nivel-nota', text: (C ? C.textoEstrelas(h.e, h.m) : h.e) + ' · ' + formatarData(h.t) })
        ]))));
      }
      const nTrofeus = Object.keys(info.trofeus).length;
      caixa.appendChild(el('p', { class: 'def-estado', text: '📒 ' + Math.floor(numAutocolantes(info.estrelasGanhas)) + ' de ' + TODOS.length + ' autocolantes · 🏆 ' + nTrofeus + ' de ' + TROFEUS.length + ' troféus · jogou em ' + pl(info.dias.length, 'dia', 'dias diferentes') }));
      return caixa;
    }

    desenhar();
    return raiz;
  }

  // ===== Ao abrir a app: se houver várias crianças, pergunta quem vai jogar =====
  document.addEventListener('DOMContentLoaded', () => {
    comecarSessao();
    const h = location.hash.replace(/^#\/?/, '');
    if (estado.lista.length > 1 && !sessionStorage.getItem('perfil:escolhido') && h === '') {
      sessionStorage.setItem('perfil:escolhido', '1');
      App.ir('#/perfis');
    }
  });

  window.Perfis = {
    atual: () => Object.assign({}, perfilAtual()),
    lista: () => estado.lista.map(p => Object.assign({}, p)),
    trocar, criar, editar, apagar, limparProgresso, abrirCadernetaPorCima,
    prefixoDados,
    adaptativo,
    registarResultado,
    registarPrefixo(p) { if (!PREFIXOS.includes(p)) PREFIXOS.push(p); },
    painel
  };
})();

/* Service worker: guarda a app em cache para funcionar sem internet.
 * Ao alterar ficheiros, aumentar a versão em js/versao.js para os dispositivos receberem a nova versão.
 */
importScripts('js/versao.js');
const CACHE = 'gameon-' + self.VERSAO_APP;

const FICHEIROS = [
  './',
  'index.html',
  'css/style.css',
  'css/matematica.css',
  'css/pintar.css',
  'css/puzzle.css',
  'css/portugues.css',
  'css/caminho.css',
  'css/memoria.css',
  'css/perfis.css',
  'css/ingles.css',
  'css/musica.css',
  'css/natureza.css',
  'js/versao.js',
  'js/toque.js',
  'js/som.js',
  'js/app.js',
  'js/comum.js',
  'js/arrastar-ordem.js',
  'js/perfis.js',
  'js/musica.js',
  'js/jogos/contas.js',
  'js/jogos/ordenar.js',
  'js/jogos/mat-quiz.js',
  'js/jogos/matematica-mais.js',
  'js/jogos/moedas.js',
  'js/jogos/pintar-desenhos.js',
  'js/jogos/pintar.js',
  'js/jogos/pintar-guiada.js',
  'js/jogos/puzzle-imagens.js',
  'js/jogos/puzzle.js',
  'js/jogos/deslizar.js',
  'js/jogos/cenarios-dados.js',
  'js/jogos/cenarios.js',
  'js/jogos/labirinto.js',
  'js/jogos/diferencas-cenarios.js',
  'js/jogos/diferencas.js',
  'js/jogos/portugues-comum.js',
  'js/jogos/baloes-letras.js',
  'js/jogos/primeira-letra.js',
  'js/jogos/montar-palavras.js',
  'js/jogos/memoria-letras.js',
  'js/jogos/tracar-tracos.js',
  'js/jogos/tracar-letras.js',
  'js/jogos/ligar-palavras.js',
  'js/jogos/frases-rimas.js',
  'js/jogos/caminho-escolhas.js',
  'js/jogos/caminho.js',
  'js/jogos/caminho-desafios.js',
  'js/jogos/caminho-radical.js',
  'js/jogos/caminho-3d.js',
  'js/jogos/caminho-3d-jogos.js',
  'js/vendor/three.min.js',
  'js/jogos/memoria-imagens.js',
  'js/jogos/ingles-comum.js',
  'js/jogos/ingles-escolher.js',
  'js/jogos/ingles-pares.js',
  'js/jogos/musica-instrumentos.js',
  'js/jogos/musica-jogos.js',
  'js/jogos/musica-ouvido.js',
  'js/jogos/natureza-sons.js',
  'js/jogos/natureza-animais.js',
  'js/jogos/natureza-estacoes.js',
  'sons/animais/abelha.mp3',
  'sons/animais/cao.mp3',
  'sons/animais/cavalo.mp3',
  'sons/animais/cobra.mp3',
  'sons/animais/coruja.mp3',
  'sons/animais/elefante.mp3',
  'sons/animais/galinha.mp3',
  'sons/animais/galo.mp3',
  'sons/animais/gato.mp3',
  'sons/animais/grilo.mp3',
  'sons/animais/leao.mp3',
  'sons/animais/lobo.mp3',
  'sons/animais/macaco.mp3',
  'sons/animais/ovelha.mp3',
  'sons/animais/passaro.mp3',
  'sons/animais/pato.mp3',
  'sons/animais/porco.mp3',
  'sons/animais/rato.mp3',
  'sons/animais/sapo.mp3',
  'sons/animais/vaca.mp3',
  'js/definicoes.js',
  'fonts/playwrite-pt.woff2',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    // cache: 'reload' garante que vêm do servidor e não de uma cópia antiga do browser
    caches.open(CACHE)
      .then(cache => cache.addAll(FICHEIROS.map(f => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(nomes => Promise.all(nomes.filter(n => n !== CACHE).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
      .then(() => self.clients.matchAll({ type: 'window' }))
      .then(janelas => janelas.forEach(j => j.postMessage({ tipo: 'atualizado', versao: self.VERSAO_APP })))
  );
});

// A página pode perguntar que versão este service worker serve
self.addEventListener('message', event => {
  if (event.data && event.data.tipo === 'versao' && event.source) {
    event.source.postMessage({ tipo: 'versao', versao: self.VERSAO_APP });
  }
});

// Ficheiros da app: servidos SEMPRE da cache desta versão (assim nunca se misturam versões).
// Uma versão nova só entra quando o service worker novo é instalado.
// Outros pedidos: internet primeiro, cache se não houver ligação.
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // Pedidos para procurar atualizações vão sempre à internet
  if (url.searchParams.has('verificar')) return;

  event.respondWith(
    caches.open(CACHE).then(cache =>
      cache.match(req, { ignoreSearch: true }).then(emCache => {
        if (emCache) return emCache;
        return fetch(req)
          .then(resp => {
            if (resp && resp.ok && req.mode !== 'navigate') cache.put(req, resp.clone());
            return resp;
          })
          .catch(() => req.mode === 'navigate' ? cache.match('index.html') : undefined);
      })
    )
  );
});

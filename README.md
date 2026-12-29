# Jogos para Crianças

Jogos educativos para crianças dos 6 aos 9 anos, em português de Portugal: matemática, pintar, puzzles, português e aventura.

É uma web app (PWA) feita só com HTML, CSS e JavaScript, sem frameworks nem passo de compilação. Funciona online e offline no iPad, iPhone e noutros browsers.

## Instalar no iPad ou iPhone

1. Abrir o endereço da app no Safari.
2. Tocar em **Partilhar** e depois em **Adicionar ao ecrã principal**.
3. Abrir a app a partir do ícone. Depois da primeira abertura com internet, funciona sem internet.

## Estrutura

| Ficheiro | Para que serve |
| --- | --- |
| `index.html` | Página principal |
| `css/style.css` | Estilos (botões grandes, cores, toque) |
| `js/app.js` | Menus e navegação; os jogos registam-se com `App.registarJogo(...)` |
| `js/jogos/pintar.js`, `js/jogos/pintar-desenhos.js`, `js/jogos/pintar-guiada.js`, `css/pintar.css` | Jogos de pintura: Colorir, Pintura guiada (com exemplo pintado), Pintar por números, Desenho livre (várias folhas) e Os meus desenhos |
| `js/jogos/puzzle.js`, `js/jogos/puzzle-imagens.js`, `css/puzzle.css` | Jogo de puzzle: Quebra-cabeças (4, 9 ou 16 peças arrastáveis, imagens em SVG) |
| `js/jogos/deslizar.js` | Jogo de puzzle Desliza: imagem baralhada com um espaço vazio (3×3 ou 4×4), peças arrastam-se ou tocam-se |
| `js/jogos/cenarios.js`, `js/jogos/cenarios-dados.js` | Jogo Cada coisa no seu lugar: arrastar objetos para o sítio certo em 9 cenários (3 níveis de 3 cenários) |
| `js/jogos/labirinto.js` | Jogo Labirintos: labirintos gerados ao acaso (5×5, 8×8, 11×11, Gigante 21×21 com becos enganadores e Muito difícil 15×15 com nevoeiro), arrastar a personagem ou usar as setas |
| `js/jogos/diferencas.js` | Jogo Descobre as diferenças: 6 níveis (3 a 12 diferenças); os 3 últimos usam os cenários ricos de `js/jogos/diferencas-cenarios.js` e diferenças subtis (espelho, rodar, mover, parecido) |
| `js/jogos/portugues-comum.js`, `css/portugues.css` | Português: letras escolhidas pelo adulto (Definições › Letras), lista de palavras com imagens e sílabas, voz em pt-PT |
| `js/jogos/baloes-letras.js`, `primeira-letra.js`, `montar-palavras.js`, `memoria-letras.js` | Jogos de Português: Balões de letras, Primeira letra, Soletrar, Sílabas e Memória |
| `js/jogos/caminho.js`, `css/caminho.css` | Aventura: Caminho Mágico, jogo em tempo real (canvas). Dedo no ecrã = andar, deslizar = virar; poderes Gigante, Pequenino, Rapidez, Íman e Bolha; quem sai do caminho cai no abismo |
| `js/jogos/caminho-desafios.js` | Caminho das Letras (apanhar as letras da palavra pela ordem) e Caminho das Contas (apanhar o resultado certo); 3 erros = começar de novo; definições no ecrã do jogo (guardadas em `caminho-letras:config` / `caminho-contas:config`) |
| `js/jogos/caminho-radical.js` | Caminho Radical: 10 níveis seguidos (mais de 1 minuto cada), caminho cada vez mais estreito e com curvas apertadas, adversários (joaninhas, pedregulhos, vento, pássaros). Os níveis abrem-se um a um. Nos caminhos, a pontuação é uma barra de estrelas que enche |
| `js/jogos/caminho-3d.js`, `caminho-3d-jogos.js`, `js/vendor/three.min.js` | Na Aventura (junta 2D e 3D): os mesmos caminhos (Mágico, Letras, Contas, Radical) em 3D e o Aventureiro 3D (8 níveis com subidas, descidas, buracos para saltar com o botão ⬆️ Saltar, duplo salto com dois toques, muros altos e queda livre), com a câmara atrás do Pipo a rodar com ele. Usa three.js (MIT, só as partes necessárias, carregado quando se abre um jogo 3D) |
| `caminho3d-extremo` (em `caminho-3d-jogos.js`) | Extremo 3D: 10 níveis muito estreitos e rápidos, cheios de adversários, pedras, buracos e muros; todos os níveis abertos. O separador Aventura mostra o 2D ao lado do 3D |
| `caminho3d-corrida` (em `caminho-3d-jogos.js`) | Sempre a Correr 3D: a personagem corre sozinha e nunca para (`nivel.sempreAnda` no motor 3D), o dedo só vira e o botão salta; 10 níveis abertos, cada um mais rápido. Bater num obstáculo tira estrelas mas não trava |
| `js/jogos/caminho-escolhas.js` | Escolhas dos caminhos: personagem (Pipo, Lili, Bru, Pingo, Sapi, Dino), mundo temático (7 + surpresa), 1 a 4 jogadores à vez no mesmo caminho (também nas Letras e Contas), foto do jogador como cara da personagem, classificação final e mapa de níveis com estrelas |
| `js/jogos/memoria-imagens.js`, `css/memoria.css` | Jogo Memória (categoria Memória): pares de imagens em 7 níveis (6 a 21 pares), 1 a 4 jogadores à vez, as cartas ganhas voam para a montra de cada jogador e no fim aparece o pódio |
| `js/jogos/ingles-comum.js`, `ingles-escolher.js`, `ingles-pares.js`, `css/ingles.css` | Jogos de Inglês: Que palavra é?, Encontra a imagem, Ouve e encontra e Pares, com 6 temas (cores, números, animais, comida, coisas, corpo) e voz inglesa opcional (Definições) |
| `js/jogos/musica-instrumentos.js`, `musica-jogos.js`, `musica-ouvido.js`, `css/musica.css` | Jogos de Música: Xilofone e Piano (tocar, gravar e ouvir), Repete a música (6 níveis, os últimos sem cores), Canções, e jogos de audição com níveis crescentes (`musica-ouvido.js`): Agudo ou grave (7), Sobe ou desce (9), Encontra a nota, Igual ou diferente, Conta as notas, Que instrumento é? e Forte e rápido. Sons gerados com Web Audio; a música de fundo pausa durante estes jogos (`Musica.pausar`) |
| `js/jogos/natureza-sons.js`, `natureza-animais.js`, `natureza-estacoes.js`, `css/natureza.css` | Ciência e natureza: Sons dos animais (20 animais com gravações reais CC0 em `sons/animais/`, créditos em `sons/animais/CREDITOS.txt`; Explorar + 3 níveis), Onde vivem? (arrastar animais para quinta, mar, selva, gelo e floresta) e Estações do ano (cada coisa na sua estação, a roda das estações, que roupa levo?) |
| `js/arrastar-ordem.js` | Arrastar para mudar a ordem (dedo, rato ou setas do teclado): usado para a ordem dos jogadores na Memória e nos caminhos |
| `js/som.js` | Contexto de som único, partilhado por toda a app: `Som.contexto()`. Fecha-se ao sair da app e renova-se no primeiro toque ao voltar (no iPhone/iPad o som podia ficar mudo). Nunca criar outro `AudioContext` |
| `js/musica.js` | Música ambiente calma (caixinha de música) composta no momento com Web Audio: sem ficheiros de som, sem direitos de autor de terceiros, funciona offline. No Caminho Mágico muda para um estilo "aventura" mais rápido (`Musica.estilo('aventura')`). Liga/desliga em Definições |
| `js/jogos/tracar-letras.js`, `tracar-tracos.js`, `ligar-palavras.js`, `frases-rimas.js` | Mais jogos de Português: Traçar letras (seguir as setas com o dedo, traços de imprensa e manuscrita), Ler e ligar, Frases e rimas |
| `fonts/playwrite-pt.woff2` | Letra manuscrita portuguesa (Playwrite Portugal, licença OFL em `fonts/OFL-playwrite-pt.txt`) para os jogos de Português |
| `sw.js` | Service worker para funcionar offline |
| `manifest.webmanifest` | Nome, ícones e modo ecrã inteiro |
| `.github/workflows/pages.yml` | Publicação automática no GitHub Pages a cada alteração em `main` |

## Experimentar no computador

```sh
python3 -m http.server 8000
```

Depois abrir http://localhost:8000.

## Novas versões

A versão (formato `vX.Y.Z`) está em `js/versao.js` e aparece no ecrã inicial. Em cada publicação aumenta-se o número da direita; depois do 9 passa para a casa à esquerda (v0.0.9 → v0.1.0). Mudar a versão faz os dispositivos descarregarem a app nova.

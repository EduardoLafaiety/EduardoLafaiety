// Builds README.md + pixel-art assets (section headers and 1-bit icons).
// Usage: node scripts/build.js
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets');
const ICONS = path.join(ASSETS, 'icons');

// ───────────────────────── 5x7 pixel font for headers ─────────────────────────
const FONT = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '#.#.#', '.#.#.'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  2: ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  3: ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
};

const sq = (x, y) => `M${x} ${y}h1v1h-1z`;

function textPath(str, x0, y0) {
  let d = '';
  [...str].forEach((ch, i) => FONT[ch].forEach((row, r) =>
    [...row].forEach((c, col) => { if (c === '#') d += sq(x0 + i * 6 + col, y0 + r); })));
  return d;
}

// Header: white card, 1px black border, hard drop shadow, blue number, highlighted label.
function header(num, label) {
  const pad = 3, sh = 2;
  const numW = num.length * 6 - 1, labW = label.length * 6 - 1;
  const innerW = numW + 6 + labW;
  const w = innerW + pad * 2 + 2, h = 7 + pad * 2 + 2;
  const lx = 1 + pad + numW + 6, ty = 1 + pad;
  const S = 3;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w + sh} ${h + sh}" width="${(w + sh) * S}" height="${(h + sh) * S}" shape-rendering="crispEdges">
<rect x="${sh}" y="${sh}" width="${w}" height="${h}" fill="#111"/>
<rect x="0" y="0" width="${w}" height="${h}" fill="#111"/>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" fill="#fff"/>
<rect x="${lx - 1}" y="${ty + 3}" width="${labW + 2}" height="4" fill="#ffc83d"/>
<rect x="${lx - 1}" y="${ty + 7}" width="${labW + 2}" height="1" fill="#111"/>
<path d="${textPath(num, 1 + pad, ty)}" fill="#1d4ed8"/>
<path d="${textPath(label, lx, ty)}" fill="#111"/>
</svg>`;
}

// ───────────────────────── 16x16 1-bit icons ─────────────────────────
const ICON_ART = {
  java: [
    '................',
    '.....#...#......',
    '....#...#.......',
    '.....#...#......',
    '....#...#.......',
    '................',
    '.###########....',
    '.###########.##.',
    '.###########..#.',
    '.###########..#.',
    '.###########.##.',
    '..#########.....',
    '...#######......',
    '................',
    '#############...',
    '................',
  ],
  spring: [
    '................',
    '..........#####.',
    '.......########.',
    '.....##########.',
    '....###########.',
    '...######..####.',
    '...####..######.',
    '..####.########.',
    '..###.#########.',
    '..##.#########..',
    '..#.#########...',
    '..#.########....',
    '.#..######......',
    '.#..............',
    '#...............',
    '................',
  ],
  postgresql: [
    '................',
    '...##########...',
    '.##..........##.',
    '.#............#.',
    '.##..........##.',
    '.#.##########.#.',
    '.#............#.',
    '.#...###.###..#.',
    '.#...#.#.#....#.',
    '.#...###.#.#..#.',
    '.#...#...#.#..#.',
    '.#...#...###..#.',
    '.#............#.',
    '.##..........##.',
    '...##########...',
    '................',
  ],
  mysql: [
    '................',
    '...##########...',
    '.##..........##.',
    '.#............#.',
    '.##..........##.',
    '.#.##########.#.',
    '.#............#.',
    '.#...#.#.#.#..#.',
    '.#...###.#.#..#.',
    '.#...#.#..#...#.',
    '.#...#.#..#...#.',
    '.#...#.#..#...#.',
    '.#............#.',
    '.##..........##.',
    '...##########...',
    '................',
  ],
  redis: [
    '................',
    '...##########...',
    '.##..........##.',
    '.#............#.',
    '.##..........##.',
    '.#.##########.#.',
    '.#............#.',
    '.#...###.##...#.',
    '.#...#.#.#.#..#.',
    '.#...##..#.#..#.',
    '.#...#.#.#.#..#.',
    '.#...#.#.##...#.',
    '.#............#.',
    '.##..........##.',
    '...##########...',
    '................',
  ],
  docker: [
    '................',
    '................',
    '.......##.......',
    '.......##.......',
    '....##.##.......',
    '....##.##.......',
    '.##.##.##.##..#.',
    '.##.##.##.##.###',
    '##############..',
    '###.##########..',
    '.#############..',
    '.###########....',
    '..#########.....',
    '....#####.......',
    '................',
    '................',
  ],
  kubernetes: [
    '................',
    '.......##.......',
    '.....######.....',
    '...##..##..##...',
    '..###..##..###..',
    '..#.##.##.##.#..',
    '.##..######..##.',
    '.######..######.',
    '.######..######.',
    '.##..######..##.',
    '..#.##.##.##.#..',
    '..###..##..###..',
    '...##..##..##...',
    '.....######.....',
    '.......##.......',
    '................',
  ],
  aws: [
    '................',
    '................',
    '................',
    '................',
    '###.#...#.###...',
    '..#.#...#.#.....',
    '###.#.#.#.###...',
    '#.#.#.#.#...#...',
    '###..#.#..###...',
    '................',
    '.#..........#.#.',
    '..##########..#.',
    '...........###..',
    '................',
    '................',
    '................',
  ],
  terraform: [
    '................',
    '.....####.......',
    '.....####.......',
    '.....####.####..',
    '.....####.####..',
    '.....####.####..',
    '.####.....####..',
    '.####.####......',
    '.####.####......',
    '.####.####......',
    '......####......',
    '......####......',
    '................',
    '................',
    '................',
    '................',
  ],
  linux: [
    '......####......',
    '.....######.....',
    '.....#.##.#.....',
    '.....######.....',
    '.....##..##.....',
    '....###..###....',
    '...##......##...',
    '...#........#...',
    '..##........##..',
    '..#..........#..',
    '..#..........#..',
    '..##........##..',
    '...##......##...',
    '..####....####..',
    '..#####..#####..',
    '................',
  ],
  kafka: [
    '................',
    '.....###........',
    '.....#.#........',
    '.....###...###..',
    '......#....#.#..',
    '......#...####..',
    '.....###.#......',
    '.....#.##.......',
    '.....###.#......',
    '......#...####..',
    '......#....#.#..',
    '.....###...###..',
    '.....#.#........',
    '.....###........',
    '................',
    '................',
  ],
  git: [
    '................',
    '....###.........',
    '....#.#.........',
    '....###....###..',
    '.....#.....#.#..',
    '.....#.....###..',
    '.....#......#...',
    '.....#.....#....',
    '.....#....#.....',
    '.....#...#......',
    '.....#..#.......',
    '.....#.#........',
    '....###.........',
    '....#.#.........',
    '....###.........',
    '................',
  ],
  github: [
    '.....######.....',
    '...##########...',
    '..##.######.##..',
    '.###..####..###.',
    '.###........###.',
    '####........####',
    '###..........###',
    '###..........###',
    '###..........###',
    '####........####',
    '.####......####.',
    '.#..###..######.',
    '..##.#....####..',
    '...##.....###...',
    '.....#....#.....',
    '................',
  ],
  linkedin: [
    '................',
    '................',
    '..###...........',
    '..###...........',
    '................',
    '..###..###.###..',
    '..###..########.',
    '..###..###..###.',
    '..###..###..###.',
    '..###..###..###.',
    '..###..###..###.',
    '..###..###..###.',
    '..###..###..###.',
    '................',
    '................',
    '................',
  ],
  email: [
    '................',
    '................',
    '................',
    '################',
    '##............##',
    '#.#..........#.#',
    '#..#........#..#',
    '#...#......#...#',
    '#....#....#....#',
    '#.....####.....#',
    '#..............#',
    '#..............#',
    '################',
    '................',
    '................',
    '................',
  ],
};

// Icon card: 16x16 art centered in a bordered square with a hard shadow.
function icon(rows) {
  let d = '';
  rows.forEach((row, r) => [...row].forEach((c, col) => { if (c === '#') d += sq(3 + col, 3 + r); }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="48" height="48" shape-rendering="crispEdges">
<rect x="2" y="2" width="22" height="22" fill="#111"/>
<rect x="0" y="0" width="22" height="22" fill="#111"/>
<rect x="1" y="1" width="20" height="20" fill="#fff"/>
<path d="${d}" fill="#111"/>
</svg>`;
}

// ───────────────────────── README ─────────────────────────
const README = `# Eduardo Lafaiety

**Desenvolvedor Full Stack · Python · TypeScript**

Desenvolvo aplicações web de ponta a ponta, da interface e das APIs à modelagem de dados, aos testes e à publicação. No Basketball Practice, levei à produção uma plataforma por assinatura com React, Node.js e PostgreSQL.

## [Basketball Practice](https://basketballpractice.com.br/)

Criei e publiquei uma plataforma de treinos de basquete por assinatura. O atleta planeja a rotina semanal, executa sessões guiadas em 3D e acompanha o desempenho. Sessões preparadas podem continuar offline e sincronizar os resultados quando a conexão volta.

PWA com React, TypeScript e Three.js no Cloudflare Pages, API REST com Node.js e Express no Render e PostgreSQL no Neon. Integrei o checkout do Mercado Pago e automatizei testes com Vitest e Playwright.

### Treino guiado em 3D

As capturas mostram a versão de demonstração com dados fictícios. Clique nas imagens para ampliar.

[![Sessão de lance livre com demonstração em 3D, cronômetro e contadores de acertos e erros](assets/basketball-practice/03-treino-em-3d.png)](assets/basketball-practice/03-treino-em-3d.png)

| Rotina semanal | Histórico de treinos |
| --- | --- |
| [![Planejamento de exercícios e duração por dia da semana](assets/basketball-practice/02-rotina-semanal.png)](assets/basketball-practice/02-rotina-semanal.png) | [![Registro de sessões, duração e aproveitamento por exercício](assets/basketball-practice/04-historico.png)](assets/basketball-practice/04-historico.png) |

### Arquitetura

[![Fluxograma da PWA no Cloudflare Pages, da API REST no Render e do PostgreSQL no Neon, com integração de pagamentos e testes automatizados](assets/basketball-practice/01-arquitetura.png)](assets/basketball-practice/01-arquitetura.png)

## Tecnologias

- **Frontend** · TypeScript, React, Next.js, Vite, HTML, CSS, Tailwind CSS e Three.js
- **Backend** · Python, FastAPI, Django, Node.js, Express e APIs REST
- **Banco de dados** · PostgreSQL e SQL
- **Infraestrutura e entrega** · Docker, Git, GitHub Actions, Cloudflare Pages, Render e Neon
- **Testes** · Vitest e Playwright

## Contato

[LinkedIn](https://www.linkedin.com/in/eduardolafaietylopes/) · [E-mail](mailto:deveducontato@gmail.com)
`;

fs.mkdirSync(ICONS, { recursive: true });
for (const [id, rows] of Object.entries(ICON_ART)) {
  if (rows.length !== 16 || rows.some(r => r.length !== 16)) throw new Error(`icon ${id} is not 16x16`);
  fs.writeFileSync(path.join(ICONS, `${id}.svg`), icon(rows));
}
fs.writeFileSync(path.join(ASSETS, 'h-stack.svg'), header('01', 'STACK'));
fs.writeFileSync(path.join(ASSETS, 'h-focus.svg'), header('02', 'NOW BUILDING'));
fs.writeFileSync(path.join(ASSETS, 'h-contact.svg'), header('03', 'CONTACT'));
fs.writeFileSync(path.join(ROOT, 'README.md'), README);
console.log('README.md + assets gerados.');

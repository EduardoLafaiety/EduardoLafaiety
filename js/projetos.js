(() => {
  'use strict';

  const projects = [
    {
      id: 'fintrack',
      title: 'FinTrack',
      tags: 'React · Python · PostgreSQL',
      summary: 'Um painel de finanças pessoais para acompanhar o saldo e os gastos do mês.',
      info: 'Criei o FinTrack para organizar receitas, despesas e transferências sem conectar o banco. Ao selecionar um dia no gráfico, o extrato mostra os lançamentos daquela data. A demonstração usa dados fictícios e funciona direto no navegador.',
      url: 'https://eduardolafaiety.github.io/FinTrack/',
      slides: [
        ['Apresentação', 'Cartão preto com linhas coloridas, uma moeda e uma nota sobre fundo branco.'],
        ['Visão geral', 'Painel com saldo consolidado, gráfico diário e movimentações de uma conta de demonstração.'],
        ['Contas', 'Cartões digitais e os saldos separados da conta principal e da reserva.']
      ]
    },
    {
      id: 'kato',
      title: 'KATO14',
      tags: 'JavaScript · WebGL',
      summary: 'Uma coleção interativa de adesivos das 16 equipes de Katowice 2014.',
      info: 'Organizei a história das 16 equipes do torneio de Counter-Strike em 48 cenas. Ao girar o adesivo, a luz revela as diferenças entre os acabamentos Holo, Gold e Foil. A rolagem leva da arte de cada equipe à sua trajetória no campeonato.',
      slides: [
        ['iBUYPOWER', 'Adesivo da iBUYPOWER com uma pantera vermelha sobre uma parede grafitada.'],
        ['Titan', 'Adesivo azul da equipe francesa Titan com acabamento holográfico.'],
        ['História da Titan', 'Relato da fase de grupos ao lado do adesivo da Titan visto de outro ângulo.']
      ]
    },
    {
      id: 'traco',
      title: 'Banco Traço',
      tags: 'Direção de arte · Conceito',
      summary: 'Um estudo visual que acompanha um Pix até uma meta de viagem.',
      info: 'Desenhei a sequência de cinco cenas para um banco fictício. Um traço verde sai do chip, sublinha o saldo e ganha volume até virar o caminho da viagem. A última cena mostra quanto falta para atingir a meta.',
      slides: [
        ['Do Pix ao plano', 'Cartão metálico com uma gravura verde e um traço que sai do chip em direção ao título.'],
        ['Sequência visual', 'Quatro cenas com o saldo, detalhes do cartão, o progresso da viagem e o valor que falta.']
      ]
    },
    {
      id: 'basquete',
      title: 'Basketball Practice',
      tags: 'React · PWA',
      summary: 'Um aplicativo para montar a semana de treinos e acompanhar a evolução na quadra.',
      info: 'No Basketball Practice, a pessoa escolhe o nível e os dias disponíveis, monta a rotina e registra cada sessão. Os programas trabalham fundamentos como arremesso, drible e defesa. O painel de conquistas mostra quantos treinos faltam para ganhar a próxima medalha.',
      slides: [
        ['Minha semana', 'Jogador de basquete em uma quadra ao lado do calendário semanal e dos treinos por nível.'],
        ['Programas', 'Programas de treino com filtros de nível e opções de arremesso, drible e defesa.'],
        ['Conquistas', 'Painel de conquistas com medalhas e barras que mostram o progresso das sessões.']
      ]
    }
  ];

  const byId = id => document.getElementById(id);
  const detail = byId('detail');
  const close = detail.querySelector('.close');
  const preview = byId('preview');
  const enlarge = byId('enlarge');
  const visit = byId('visit');
  const storageKey = 'lafaiety.garagem.v1';
  const visited = new Set();
  let current = 0;
  let slide = 0;

  function updateScore() {
    byId('score').textContent = `${visited.size}/${projects.length}`;
  }

  // Os IDs armazenados continuam válidos se a ordem da garagem mudar.
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) {
      projects.forEach(({ id }, index) => {
        if (saved.includes(id)) visited.add(index);
      });
    }
  } catch { /* A contagem também funciona sem armazenamento local. */ }
  updateScore();

  function imagePath(project, index) {
    const extension = project.id === 'kato' ? 'jpg' : 'webp';
    return `assets/obras/${project.id}-${index + 1}.${extension}`;
  }

  function showSlide(index) {
    const project = projects[current];
    const count = project.slides.length;
    slide = (index + count) % count;
    const [caption, alt] = project.slides[slide];
    preview.src = imagePath(project, slide);
    preview.alt = alt;
    byId('slide-title').textContent = `${slide + 1}/${count} · ${caption}`;
    window.Radio8?.fx('select');
  }

  function setLarge(large) {
    detail.classList.toggle('large', large);
    enlarge.setAttribute('aria-pressed', String(large));
    enlarge.setAttribute('aria-label', large ? 'Reduzir imagem' : 'Ampliar imagem');
    detail.scrollTop = 0;
  }

  function open(index) {
    if (!Number.isInteger(index) || !projects[index]) return;
    current = index;
    const project = projects[index];
    byId('category').textContent = project.tags;
    byId('project-title').textContent = project.title;
    byId('project-info').textContent = project.info;
    visit.hidden = !project.url;
    if (project.url) visit.href = project.url;
    else visit.removeAttribute('href');
    setLarge(false);
    showSlide(0);
    if (!detail.open) detail.showModal();
    close.focus({ preventScroll: true });
    if (!visited.has(index)) {
      visited.add(index);
      updateScore();
      try {
        localStorage.setItem(storageKey, JSON.stringify([...visited].map(i => projects[i].id)));
      } catch { /* O navegador pode restringir a gravação. */ }
    }
  }

  projects.forEach((project, index) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'work';
    card.dataset.project = project.id;
    card.setAttribute('aria-haspopup', 'dialog');
    card.setAttribute('aria-controls', 'detail');
    card.setAttribute('aria-label', `Ver projeto ${project.title}`);
    card.innerHTML = `
      <span class="cover"><img src="${imagePath(project, 0)}" alt="" loading="lazy" decoding="async"></span>
      <div class="work-heading">
        <span class="work-tags">${project.tags}</span>
        <h3>${project.title}</h3>
        <svg aria-hidden="true"><use href="#open"/></svg>
      </div>
      <p class="work-copy">${project.summary}</p>`;
    card.addEventListener('click', () => open(index));
    byId('cards').append(card);
  });

  byId('prev').addEventListener('click', () => showSlide(slide - 1));
  byId('next').addEventListener('click', () => showSlide(slide + 1));
  byId('next-work').addEventListener('click', () => open((current + 1) % projects.length));
  close.addEventListener('click', () => detail.close());
  detail.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      event.stopPropagation();
      showSlide(slide + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  detail.addEventListener('click', event => {
    if (event.target !== detail) return;
    const { left, right, top, bottom } = detail.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
      detail.close();
    }
  });

  let touchStart = null;
  let swiped = false;
  enlarge.addEventListener('pointerdown', event => {
    swiped = false;
    touchStart = event.isPrimary && event.pointerType === 'touch' ? event : null;
  });
  enlarge.addEventListener('pointercancel', () => { touchStart = null; });
  enlarge.addEventListener('pointerup', event => {
    if (!touchStart) return;
    const dx = event.clientX - touchStart.clientX;
    const dy = event.clientY - touchStart.clientY;
    touchStart = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
    swiped = true;
    showSlide(slide + (dx < 0 ? 1 : -1));
  });
  enlarge.addEventListener('click', event => {
    if (swiped && event.detail) return;
    setLarge(!detail.classList.contains('large'));
  });

  window.Galeria = { projects, open, visited };
})();

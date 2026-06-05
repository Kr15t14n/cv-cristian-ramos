(() => {
  'use strict';
  const root = document.documentElement;
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Tema
  $('#tema').addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('tema', root.dataset.theme); } catch (e) {}
  });

  // Entrada de bloques al hacer scroll
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -40px' });
  $$('.rv').forEach(el => io.observe(el));

  // El fragmento de código se "teclea" conservando los colores
  const code = $('#snippet code');
  if (!still) {
    const pre = code.parentElement;
    pre.style.minHeight = pre.offsetHeight + 'px';
    const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push([walker.currentNode, walker.currentNode.textContent]);
    nodes.forEach(([n]) => n.textContent = '');
    let i = 0, j = 0;
    const timer = setInterval(() => {
      if (i >= nodes.length) return finish();
      const [node, text] = nodes[i];
      j += 2;
      node.textContent = text.slice(0, j);
      if (j >= text.length) { i++; j = 0; }
    }, 22);
    var finish = () => {
      clearInterval(timer);
      nodes.forEach(([n, t]) => n.textContent = t);
      pre.style.minHeight = '';
    };
    addEventListener('beforeprint', finish);
  }

  // Terminal
  const out = $('#salida'), input = $('#cmd');
  const goto = id => () => {
    document.getElementById(id).scrollIntoView();
    return `abriendo ${$(`.tree a[href="#${id}"]`).dataset.file}…`;
  };
  const commands = {
    ayuda: () => 'comandos: whoami, stack, contacto, experiencia,\ncertificacion, competencias, proyectos, formacion, clear',
    whoami: () => 'Cristian Estuardo Ramos Pérez\nIngeniero en Sistemas · Full Stack Senior Developer',
    stack: () => '.NET · C# · Node.js · Vue.js · Angular · React\nAWS · GCP · Azure · Docker · SQL Server',
    contacto: () => 'ing.CristianRamos@gmail.com\n+502 5632-2715',
    experiencia: goto('experiencia'),
    certificacion: goto('certificacion'),
    competencias: goto('competencias'),
    proyectos: goto('proyectos'),
    formacion: goto('formacion')
  };
  const print_ = (text, cls) => {
    const line = document.createElement('div');
    if (cls) line.className = cls;
    line.textContent = text;
    out.append(line);
    out.scrollTop = out.scrollHeight;
  };
  const run = raw => {
    const name = raw.trim();
    if (!name) return;
    const key = name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    if (key === 'clear') { out.textContent = ''; return; }
    print_('$ ' + name, 'in');
    print_(Object.hasOwn(commands, key) ? commands[key]() : `${name}: comando no encontrado. Escribe "ayuda".`);
  };
  $('#consola').addEventListener('submit', e => { e.preventDefault(); run(input.value); input.value = ''; });
  $$('.chips button').forEach(b => b.addEventListener('click', () => run(b.textContent)));
  run('whoami');
  print_('Escribe "ayuda" para ver los comandos.');

  // Pestañas por país
  const tabs = $$('[role=tab]');
  const select = tab => tabs.forEach(t => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', e => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const next = tabs[(i + step + tabs.length) % tabs.length];
      select(next);
      next.focus();
    });
  });

  // Búsqueda de competencias
  const search = $('#buscar');
  const clean = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  search.addEventListener('input', () => {
    const q = clean(search.value.trim());
    let total = 0;
    $$('.group').forEach(group => {
      let found = 0;
      group.querySelectorAll('li').forEach(li => {
        const match = clean(li.textContent).includes(q);
        li.hidden = !match;
        li.classList.toggle('hit', Boolean(q) && match);
        if (match) found++;
      });
      group.hidden = !found;
      group.classList.add('on');
      total += found;
    });
    $('#vacio').hidden = total > 0;
  });

  // Números de línea
  const ro = new ResizeObserver(entries => entries.forEach(({ target }) => {
    const gutter = target.previousElementSibling;
    const lh = parseFloat(getComputedStyle(document.body).lineHeight);
    const count = Math.max(1, Math.floor((target.offsetHeight - 80) / lh));
    gutter.dataset.n = Array.from({ length: count }, (_, i) => i + 1).join('\n');
  }));
  $$('.code').forEach(c => ro.observe(c));

  // Archivo activo, pestaña y barra de estado
  const links = $$('.tree a');
  const sections = links.map(a => $(a.hash));
  let current = -1;
  const mark = () => {
    const max = root.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, scrollY / max) : 0;
    let now = 0;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.4) now = i; });
    if (p > 0.995) now = sections.length - 1;
    $('#progreso').style.transform = `scaleX(${p})`;
    $('#st-pos').textContent = Math.round(p * 100) + '%';
    if (now === current) return;
    current = now;
    links.forEach((a, i) => i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    const name = links[now].dataset.file;
    $('#tab').textContent = $('#st-file').textContent = name;
    const nav = $('.tree');
    if (nav.scrollWidth > nav.clientWidth) nav.scrollLeft = links[now].offsetLeft - 40;
  };
  addEventListener('scroll', mark, { passive: true });
  mark();

  // Imprimir
  let opened = [];
  addEventListener('beforeprint', () => {
    search.value = '';
    search.dispatchEvent(new Event('input'));
    opened = $$('details:not([open])');
    opened.forEach(d => d.open = true);
  });
  addEventListener('afterprint', () => opened.forEach(d => d.open = false));
  $('#imprimir').addEventListener('click', () => window.print());
})();

(() => {
  const select = selector => document.querySelector(selector);
  const theme = select('#theme');
  const root = document.documentElement;
  const canvas = select('#court');
  const ctx = canvas.getContext('2d');
  const motion = select('#motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let width, height, margin, color, frame, last = 0, time = 0, paused = false;

  function setTheme(dark) {
    root.classList.toggle('dark', dark);
    theme.setAttribute('aria-pressed', dark);
    color = getComputedStyle(root).getPropertyValue('--ball').trim();
    draw();
  }
  theme.onclick = () => {
    setTheme(!root.classList.contains('dark'));
    try { localStorage.setItem('theme', root.className); } catch {}
  };

  const expand = select('#expand');
  function showNews(all) {
    select('#updates').querySelectorAll('li').forEach((row, index) => {
      row.hidden = !all && index >= 5;
    });
    expand.textContent = all ? 'Show less' : 'All news';
    expand.setAttribute('aria-expanded', all);
  }
  if (expand) {
    expand.hidden = false;
    expand.onclick = () => showNews(expand.getAttribute('aria-expanded') !== 'true');
    showNews(false);
  }

  const viewer = select('#figure-view');
  if (viewer?.showModal) {
    viewer.addEventListener('click', event => {
      if (event.target === viewer) viewer.close();
    });
    document.querySelectorAll('.preview').forEach(link => {
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const image = viewer.querySelector('img');
        image.src = link.href;
        image.alt = link.querySelector('img').alt;
        viewer.showModal();
      });
    });
  }

  const filters = select('#filters');
  if (filters) filters.hidden = false;
  filters?.querySelectorAll('button').forEach(button => {
    button.onclick = () => {
      filters.querySelector('[aria-pressed=true]').setAttribute('aria-pressed', false);
      button.setAttribute('aria-pressed', true);
      document.querySelectorAll('article').forEach(paper => {
        paper.hidden = button.dataset.kind !== 'All' && paper.dataset.kind !== button.dataset.kind;
      });
    };
  });

  const sections = Array.from(document.querySelectorAll('main section'));
  const links = document.querySelectorAll('nav a');
  function onScroll() {
    const active = sections.filter(section => section.getBoundingClientRect().top <= 115).pop() || sections[0];
    links.forEach(link => {
      if (link.hash ? link.hash === '#' + active?.id : link.pathname === location.pathname) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Sample the front hemisphere in a character grid. The white seams rotate with the ball.
  function ball(x, y, radius, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const step = Math.max(3, radius / 14);
    ctx.font = step * 1.28 + 'px monospace';
    for (let j = -radius; j <= radius; j += step) {
      for (let i = -radius; i <= radius; i += step) {
        const u = i / radius, v = j / radius;
        const depth = 1 - u*u - v*v;
        if (depth < 0) continue;
        const z = Math.sqrt(depth);
        const seam = Math.abs(Math.abs(u) - .35 - .54*v*v);
        if (seam < Math.max(.075, step / radius * .58) && depth > .04) continue;
        ctx.globalAlpha = depth < .1 ? .65 : .32 + .43 * z;
        ctx.fillText(depth < .1 ? '+' : v - u > .3 ? '#' : z > .8 ? '*' : ':', i, j);
      }
    }
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const radius = Math.min(55, margin * .29);
    for (const side of [0, 1]) {
      const t = time / (side ? 5.8 : 6.4) + (side ? .48 : .91);
      const position = phase => {
        const p = phase - Math.floor(phase);
        const x = margin * (.5 + .14 * Math.sin(phase * Math.PI));
        const top = radius + (width <= 720 ? 8 : 88);
        const travel = Math.max(0, height - top - radius - 26);
        return [side ? width - x : x, top + travel * (2*p - 1)**2];
      };
      const [x, y] = position(t);
      for (let n = 1; n <= 32; n++) {
        const [tx, ty] = position(t - n * .0026);
        ctx.globalAlpha = .38 * (1 - n/33);
        ctx.beginPath();
        ctx.arc(tx + radius * .65 * Math.sin(n*8), ty, 1.4, 0, Math.PI*2);
        ctx.fill();
      }
      ball(x, y, radius, (side ? -1 : 1) * t * 5);
    }
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    if (now - last >= 32) {
      if (last) time += Math.min(now - last, 80) / 1000;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function updateMotion() {
    cancelAnimationFrame(frame);
    motion.hidden = reduced.matches;
    motion.textContent = paused ? 'Play tennis' : 'Pause tennis';
    if (!paused && !reduced.matches && !document.hidden) frame = requestAnimationFrame(tick);
  }
  motion.onclick = () => { paused = !paused; updateMotion(); };
  reduced.addEventListener('change', updateMotion);
  document.addEventListener('visibilitychange', updateMotion);

  function resize() {
    width = root.clientWidth;
    const mobile = width <= 720 && !!select('aside');
    height = mobile ? 204 : innerHeight;
    margin = select(mobile ? 'aside' : 'main').getBoundingClientRect().left;
    const scale = Math.min(2, devicePixelRatio);
    canvas.width = width * scale;
    canvas.height = height * scale;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    canvas.style.position = mobile ? 'absolute' : 'fixed';
    canvas.style.top = mobile ? '80px' : '0';
    ctx.scale(scale, scale);
    draw();
    onScroll();
  }
  let dark = matchMedia('(prefers-color-scheme: dark)').matches;
  try { dark = (localStorage.getItem('theme') ?? (dark ? 'dark' : '')) === 'dark'; } catch {}
  resize();
  setTheme(dark);
  updateMotion();
  addEventListener('resize', resize);
})();

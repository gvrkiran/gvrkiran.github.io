// Theme 29. The same five illustrations serve as stills and as density maps for the moving dots.
(function () {
  'use strict';
  if (document.documentElement.dataset.theme !== '29' || !document.querySelector('.hero-section')) return;
  const root = document.createElement('div');
  root.id = 'walk';
  root.innerHTML = `
<main>
<header>
<a href="#home" class="brand" aria-label="Kiran Garimella, home"><strong>K.G<i>.</i></strong><span>Rutgers University</span></a>
<nav aria-label="Sections"><a href="#home" aria-current="page">Home</a><a href="#teaching">Teaching</a><a href="#projects">Projects</a><a href="#publications">Publications</a><a href="#contact">Contact</a></nav>
</header>
<div id="spread">
<div id="art" role="img" aria-label="Kiran Garimella at the Rutgers Class of 1902 Gate"><img id="still" alt=""><canvas></canvas></div>
<article id="home"><h1>Kiran <br>Garimella</h1><p class="role">Assistant Professor at Rutgers</p>
<p>I study how people use AI and how misinformation spreads on social media.</p>
<div class="links" id="profileLinks"></div></article>
<article id="teaching" hidden><h2>Teaching</h2><div class="lines" id="courses"></div></article>
<article id="projects" hidden>
<div id="projectIndex"><h2>Projects</h2>
<div class="lines" id="areas"></div></div>
<div id="projectDetail" hidden>
<button id="backToProjects">← All projects</button>
<h2 id="areaTitle"></h2>
<p id="summary"></p>
<div class="links" id="resources"></div>
</div>
</article>
<article id="publications" hidden><h2 class="long">Publications</h2><div class="lines" id="papers"></div><div class="links"><a href="publications.html">All publications →</a></div></article>
<article id="contact" hidden><h2>Contact</h2>
<p class="role">Kiran Garimella</p>
<p>School of Communication and Information<br>Rutgers University<br><span id="location"></span></p>
<div class="links" id="email"></div><div class="links" id="socials"></div></article>
</div>
<footer>
<button id="play"><span class="mark"></span><span id="label">Play tour</span></button>
<div id="rail"><div id="fill"></div><i id="bead"></i><input type="range" min="0" max="4" step=".001" value="0" aria-label="Scroll through campus"></div>
<div class="arrows"><button id="prev" aria-label="Previous section">←</button><button id="next" aria-label="Next section">→</button></div>
</footer>
</main>
`;
  document
    .querySelectorAll('body > .visually-hidden,body > .nav-bar,body > main,body > .site-footer')
    .forEach((node) => node.remove());
  document.body.prepend(root);
  const get = (id) => root.querySelector('#' + id);
  const sources = [
    'assets/campus/01-rutgers.webp',
    'assets/campus/02-teaching.webp',
    'assets/campus/03-projects.webp',
    'assets/campus/04-papers.webp',
    'assets/campus/05-contact.webp',
  ];

  function addLink(container, label, href) {
    const link = document.createElement('a');
    link.textContent = label;
    link.href = href;
    get(container).append(link);
    return link;
  }
  const profile = window.PROFILE;
  addLink('profileLinks', 'CV', profile.cvUrl);
  addLink('profileLinks', 'Google Scholar', profile.socials.scholar);
  addLink('profileLinks', 'Blog', profile.blog);
  get('location').textContent = profile.location;
  addLink('email', profile.email, 'mailto:' + profile.email).className = 'email';
  addLink('socials', 'LinkedIn', profile.socials.linkedin);
  addLink('socials', 'GitHub', profile.socials.github);

  function addRow(container, title, caption, href) {
    const row = document.createElement(href ? 'a' : 'div');
    if (href) row.href = href;
    if (caption) {
      const small = document.createElement('small');
      small.textContent = caption;
      row.append(small);
    }
    row.append(title);
    get(container).append(row);
  }
  for (const { course, term, info } of window.TEACHING) {
    // The syllabus and playlist links live in the shared course descriptions.
    const template = document.createElement('template');
    template.innerHTML = info;
    const href = template.content.querySelector('a')?.getAttribute('href');
    addRow('courses', course, href ? term : null, href);
  }
  for (const slug of ['harmful-cascades', 'whatsapp-explorer']) {
    const paper = window.PUBLICATIONS.find((p) => p.slug === slug);
    if (!paper) continue;
    const venue = paper.venue.replace(/ [0-9]{4}$/, '');
    addRow(
      'papers',
      paper.title,
      venue + ' · ' + paper.year,
      paper.links.find((l) => l.label === 'paper')?.href,
    );
  }
  const inkURL = new URL('campus-ink.js', document.currentScript.src);
  let canvas = root.querySelector('canvas');
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const mix = (a, b, t) => a + (b - a) * t;
  function smooth(a, b, t) {
    const f = clamp((t - a) / (b - a));
    return f * f * (3 - 2 * f);
  }

  const still = get('still');
  const playButton = get('play');
  const label = get('label');
  const rail = get('rail');
  const bead = get('bead');
  const fill = get('fill');
  const prevButton = get('prev');
  const nextButton = get('next');
  let width = 0,
    railWidth = 0,
    draw,
    lastRequest;
  function artAt(segment, t) {
    if (t === 1) {
      segment++;
      t = 0;
    }
    if (lastRequest && lastRequest.width === width && lastRequest.segment === segment && lastRequest.t === t)
      return;
    lastRequest = { segment, t, width };
    draw(lastRequest);
  }

  const names = ['Home', 'Teaching', 'Projects', 'Publications', 'Contact'];
  const descriptions = [
    'Kiran Garimella at the Rutgers Class of 1902 Gate',
    'Kiran explaining a scatterplot to a class',
    'Kiran at his computer',
    'Kiran reading a paper in the library',
    'A squirrel bringing Kiran an envelope at his office window',
  ];
  const sections = [...root.querySelectorAll('article')];
  const links = [...root.querySelectorAll('nav a')];
  const slider = root.querySelector('input');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stops = names.map((name, i) => {
    const s = document.createElement('i');
    s.className = 'stop';
    s.style.left = i * 25 + '%';
    rail.insertBefore(s, bead);
    return s;
  });
  let current = 0,
    ready = false,
    lastScene = -1;
  let scrollLimit = 1;
  const limit = () => scrollLimit;
  function scrollPosition() {
    return 4 * clamp(scrollY / limit());
  }
  function paint(value) {
    current = Math.min(4, Math.max(0, value));
    const segment = Math.min(3, Math.floor(current));
    const local = current - segment;
    const t = clamp((local - 0.102) / 0.796);
    const change = segment === 0 ? 0.64 : 0.56;
    const scene = !ready || reduced.matches ? Math.round(current) : segment + Number(local >= change);
    const distance = Math.abs(current - scene);
    if (scene !== lastScene) {
      if (!ready) still.src = sources[scene];
      if (lastScene === 2) showIndex(false);
      sections.forEach((section, i) => {
        section.hidden = i !== scene;
        if (i === scene) links[i].setAttribute('aria-current', 'page');
        else links[i].removeAttribute('aria-current');
      });
      get('art').setAttribute('aria-label', descriptions[scene]);
      lastScene = scene;
    }
    const fade = !ready || reduced.matches ? 0 : 1 - smooth(0.0, 0.098, Math.abs(local - change));
    sections[scene].style.opacity = 1 - fade;
    sections[scene].style.transform = 'translateY(' + (current < scene ? 1 : -1) * fade * 18 + 'px)';
    stops.forEach((stop, i) => stop.classList.toggle('past', current >= i));
    fill.style.transform = 'scaleX(' + current / 4 + ')';
    bead.style.transform = 'translate3d(' + ((current * railWidth) / 4 - 6) + 'px,0,0)';
    slider.value = current;
    const description = distance < 0.12 ? names[scene] : names[segment] + ' to ' + names[segment + 1];
    if (slider.getAttribute('aria-valuetext') !== description)
      slider.setAttribute('aria-valuetext', description);
    if (prevButton.disabled !== current < 0.015) prevButton.disabled = current < 0.015;
    if (nextButton.disabled !== current > 3.985) nextButton.disabled = current > 3.985;
    if (!ready) return;
    if (reduced.matches) artAt(scene, 0);
    else artAt(segment, t);
  }
  function size() {
    scrollLimit = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    railWidth = rail.getBoundingClientRect().width;
    const dpr = Math.min(devicePixelRatio || 1, canvas.clientWidth < 500 ? 1.75 : 2);
    width = Math.max(3, Math.round(Math.min(1350, canvas.clientWidth * dpr) / 3) * 3);
  }
  let animation = 0,
    scrollFrame = 0,
    synced = -1,
    playing = false;
  let pendingTour = false;
  function syncScroll(value) {
    synced = Math.round((limit() * value) / 4);
    if (scrollY !== synced) window.scrollTo(0, synced);
  }
  function setPosition(value) {
    syncScroll(value);
    paint(value);
  }
  let settleTimer;
  function stop() {
    clearTimeout(settleTimer);
    pendingTour = false;
    if (animation) syncScroll(current);
    cancelAnimationFrame(animation);
    cancelAnimationFrame(scrollFrame);
    animation = scrollFrame = lastGlide = 0;
    if (!playing) return;
    playing = false;
    label.textContent = 'Play tour';
    playButton.classList.remove('playing');
  }
  function go(target, tour = false) {
    stop();
    if (tour && current > 3.98) setPosition(0);
    const from = current;
    const distance = Math.abs(target - from);
    if (!distance || ((!ready || reduced.matches) && !tour)) {
      setPosition(target);
      return;
    }
    if (tour) {
      playing = true;
      label.textContent = ready ? 'Pause' : 'Loading…';
      playButton.classList.add('playing');
      if (!ready) {
        pendingTour = true;
        return;
      }
    }
    let previous = null,
      elapsed = 0;
    function tick(stamp) {
      if (previous !== null) elapsed += Math.min(60, stamp - previous);
      previous = stamp;
      let value;
      if (tour) {
        const duration = 6496;
        const units = Math.max(0, elapsed - (from === 0 ? 850 : 0)) / duration;
        const advance = Math.floor(from) + (from % 1) / 1.16 + units;
        value = Math.floor(advance) + Math.min(1, (advance % 1) * 1.16);

        if (reduced.matches) value = Math.round(value);
      } else {
        const progress = clamp(elapsed / (5600 * distance));
        value = mix(from, target, progress);
      }
      if ((target > from && value >= target) || (target < from && value <= target)) {
        paint(target);
        stop();
        return;
      }
      // Native scroll stays put during playback. On pause, finish or
      // touch takeover we reconcile it once with the visible position.
      if (value !== current) paint(value);
      animation = requestAnimationFrame(tick);
    }
    animation = requestAnimationFrame(tick);
  }
  function prev() {
    go(Math.max(0, Math.ceil(current - 0.075) - 1));
  }
  function next() {
    go(Math.min(4, Math.floor(current + 0.075) + 1));
  }
  playButton.onclick = () => (playing ? stop() : go(4, true));
  prevButton.onclick = prev;
  nextButton.onclick = next;
  slider.addEventListener('input', () => {
    stop();
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      setPosition(Number(slider.value));
    });
  });
  slider.addEventListener('pointerdown', stop);
  rail.addEventListener('click', (e) => {
    const bounds = rail.getBoundingClientRect();
    const at = (4 * (e.clientX - bounds.left)) / bounds.width;
    if (Math.abs(at - Math.round(at)) < 0.065) setPosition(Math.round(at));
  });
  root.querySelectorAll('header a').forEach((a) =>
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const target = sections.findIndex((s) => s.id === a.hash.slice(1));
      if (Math.abs(current - target) > 1.1) {
        stop();
        setPosition(target);
      } else go(target);
    }),
  );
  window.addEventListener('keydown', (e) => {
    if (
      document.getElementById('themePicker')?.dataset.open === 'true' ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.target === slider
    )
      return;
    if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key)) {
      e.preventDefault();
      next();
    }
    if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) {
      e.preventDefault();
      prev();
    }
    if (e.key === 'Home') {
      e.preventDefault();
      go(0);
    }
    if (e.key === 'End') {
      e.preventDefault();
      go(4);
    }
    if (e.key === 'Escape') stop();
    if (e.code === 'Space' && e.target === document.body) {
      e.preventDefault();
      playButton.click();
    }
  });
  function interruptPlayback() {
    if (animation) stop();
  }
  window.addEventListener('wheel', interruptPlayback, { passive: true });
  window.addEventListener(
    'touchstart',
    (e) => {
      if (!e.target.closest('button')) interruptPlayback();
    },
    { passive: true },
  );
  // Keep a single glide alive through a touch gesture. Restarting it
  // at every scroll event can starve the next animation frame on mobile.
  let lastGlide = 0;
  function glide(stamp) {
    const goal = scrollPosition();
    const gap = goal - current;
    const elapsed = lastGlide ? Math.min(50, stamp - lastGlide) : 16.67;
    lastGlide = stamp;
    if (Math.abs(gap) < 0.0004 || reduced.matches) {
      scrollFrame = lastGlide = 0;
      paint(goal);
      return;
    }
    paint(current + gap * (1 - Math.exp(-elapsed / 84)));
    scrollFrame = requestAnimationFrame(glide);
  }
  window.addEventListener(
    'scroll',
    () => {
      if (synced >= 0 && Math.abs(scrollY - synced) <= 1) return;
      // A scrollbar drag can bypass wheel/touchstart. Preserve its position.
      if (animation) {
        cancelAnimationFrame(animation);
        animation = 0;
        stop();
      }
      synced = -1;
      if (!scrollFrame) scrollFrame = requestAnimationFrame(glide);
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        const rest = Math.round(scrollPosition());
        if (Math.abs(rest - current) < 0.26) go(rest);
      }, 320);
    },
    { passive: true },
  );

  let resizeFrame = 0;
  window.addEventListener('resize', () => {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      const previousWidth = width;
      const previousRail = railWidth;
      const previousLimit = scrollLimit;
      size();
      if (width !== previousWidth || railWidth !== previousRail) setPosition(current);
      else if (previousLimit !== scrollLimit && synced >= 0) {
        synced = Math.round((scrollLimit * current) / 4);
        window.scrollTo(0, synced);
      }
    });
  });
  reduced.addEventListener('change', () => {
    stop();
    paint(current);
  });

  // Hand the visible canvas to the worker. Allow only one outstanding
  // draw and retain just the most recent input while it is busy.
  function workerRenderer(mobile) {
    return new Promise((resolve, reject) => {
      const worker = new Worker(inkURL, { type: 'module' });
      let busy = false,
        pending = null,
        started = false;
      function submit(request) {
        if (busy) {
          pending = request;
          return;
        }
        busy = true;
        worker.postMessage(request);
      }
      worker.onmessage = ({ data }) => {
        if (data === 'ready') {
          // Prepare the real display buffers before starting the clock.
          lastRequest = { width, segment: lastScene, t: 0 };
          submit(lastRequest);
        } else if (data === 'drawn') {
          if (!started) {
            started = true;
            still.hidden = true;
            resolve(submit);
          }
          busy = false;
          if (pending) {
            const latest = pending;
            pending = null;
            submit(latest);
          }
        } else if (data.error) fail(new Error(data.error));
      };
      function fail(error) {
        worker.terminate();
        lastRequest = null;
        const fresh = canvas.cloneNode(false);
        canvas.replaceWith(fresh);
        canvas = fresh;
        if (started) {
          ready = false;
          still.src = sources[lastScene];
          still.hidden = false;
          prepareTour(false).catch(showStills);
        } else reject(error);
      }
      worker.onerror = (event) => {
        event.preventDefault();
        fail(event.error || event.message);
      };
      try {
        const target = canvas.transferControlToOffscreen();
        worker.postMessage(
          { canvas: target, sources: sources.map((src) => new URL(src, document.baseURI).href), mobile },
          [target],
        );
      } catch (error) {
        fail(error);
      }
    });
  }
  function showStills(error) {
    stop();
    playButton.disabled = true;
    console.warn('Campus Tour is using still illustrations.', error);
  }
  async function prepareTour(allowWorker = true) {
    const mobile = matchMedia('(max-width:700px)').matches;
    if (allowWorker && window.Worker && canvas.transferControlToOffscreen && window.createImageBitmap) {
      try {
        draw = await workerRenderer(mobile);
      } catch (error) {
        console.warn('Using the local Campus Tour renderer.', error);
      }
    }
    if (!allowWorker || !draw) {
      const images = sources.map((src) => {
        const image = new Image();
        image.src = src;
        return image;
      });
      await Promise.all(images.map((image) => image.decode()));
      const { createRenderer } = await import(inkURL.href);
      draw = await createRenderer(canvas, images, mobile);
      still.hidden = true;
    }
    ready = true;
    paint(current);
    if (pendingTour) return go(4, true);
    if (!allowWorker) return;
    const play = new URLSearchParams(location.search).get('play');
    if (play !== null && !reduced.matches) {
      const stopAt = sections.findIndex((section) => section.id === play);
      if (stopAt > 0) {
        setPosition(stopAt - 1);
        go(stopAt);
      } else go(4, true);
    }
  }

  const areas = window.PROJECTS;
  areas.forEach((project, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = project.title;
    button.onclick = () => openArea(button, index);
    get('areas').append(button);
  });
  let selectedArea;

  function showIndex(restoreFocus) {
    get('projectDetail').hidden = true;
    get('projectIndex').hidden = false;
    if (restoreFocus) selectedArea?.focus({ preventScroll: true });
  }
  function openArea(button, index) {
    stop();
    setPosition(2);
    selectedArea = button;
    const project = areas[index];
    get('areaTitle').textContent = project.title;
    get('summary').textContent = project.summary;
    const resources = get('resources');
    resources.replaceChildren();
    for (const item of project.links || []) {
      const anchor = document.createElement('a');
      anchor.textContent = item.label;
      anchor.href = item.href;
      resources.append(anchor);
    }
    get('projectIndex').hidden = true;
    get('projectDetail').hidden = false;
    get('projectDetail').scrollTop = 0;
    get('backToProjects').focus({ preventScroll: true });
  }

  get('backToProjects').onclick = () => showIndex(true);
  root.querySelector('nav a[href="#projects"]').addEventListener('click', () => showIndex(false));
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !get('projectDetail').hidden) showIndex(true);
  });

  size();
  const hash = sections.findIndex((section) => section.id === location.hash.slice(1));
  setPosition(hash >= 0 ? hash : scrollPosition());
  prepareTour().catch(showStills);
})();

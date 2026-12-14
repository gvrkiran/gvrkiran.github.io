/* js/theme-28-dots.js
 * Theme 28 - Dots. Home page only. Replaces the standard home page with its own: the portrait breaks
 * into dots that re-form, as the visitor scrolls, into the polarization network, the map of papers by
 * research question, the classroom photo, and a last empty ring for the visitor's question.
 * Everything it shows comes from data.js; nothing here names a particular paper.
 * Static mode for screenshots: ?theme=28&p=N (N in screen heights); ?cue=1|2 shows the scroll cue.
 */
(function () {
  'use strict';
  if (document.documentElement.getAttribute('data-theme') !== '28') return;
  if (!document.querySelector('.hero-section')) return;           // the home page only

  // The standard home page is already in the document (filled in from data.js); this template takes its place.
  document.querySelectorAll('body > .visually-hidden, body > .nav-bar, body > main, body > .site-footer').forEach(n => n.remove());
  const root = document.createElement('div');
  root.id = 'dots';
  root.innerHTML = `
<a class="skip" href="index.html?theme=2">Skip to the standard site</a>
<header>
  <a href="#top">K.G.</a>
  <nav aria-label="Primary">
    <a href="publications.html">Publications</a>
    <a href="projects.html">Projects</a>
    <a href="index.html?theme=2">Standard site</a>
  </nav>
</header>

<div id="stage" aria-hidden="true">
  <canvas id="gl"></canvas>
  <img id="photo" src="kiran_img.png" alt="" />
</div>
<div id="labels"></div>
<div id="halo"></div>
<a id="tip" target="_blank" rel="noopener"><b></b><span></span></a>

<main id="main">
  <section class="step" data-h="1.5" id="top">
    <div class="pin"><div class="copy">
      <h1 id="name">Kiran Garimella</h1>
      <p class="role" id="role"></p>
    </div></div>
  </section>

  <section class="step" data-h="2.1" id="secRes">
    <div class="pin"><div class="copy">
      <p class="kicker">Research</p>
      <h2 class="q" id="resHead"></h2>
      <p>It started with polarization, the subject of my PhD: networks like this one, where people split into two groups with few links between them.</p>
      <p class="hint" id="resNote"></p>
    </div></div>
  </section>

  <section class="step" data-h="2.0" id="secMap">
    <div class="pin"><div class="copy">
      <p class="kicker">Papers</p>
      <h2>The questions behind the papers</h2>
      <p>Each circle is one paper. They sit with the question they try to answer, in the order I took the questions up.</p>
      <p class="key"><span><i class="k-slate"></i>One paper</span><span><i class="k-ring"></i>Under review</span></p>
      <p class="small" id="pointHint"></p>
    </div></div>
  </section>

  <!-- one section per question is added here by the script, from PROJECTS in data.js -->

  <section class="step" data-h="1.9" id="secNow">
    <div class="pin"><div class="copy">
      <p class="kicker">Now</p>
      <h2>What I’m working on</h2>
      <ul id="projects"></ul>
      <p class="key" id="nowKey"></p>
      <p class="links"><a href="projects.html">Projects →</a><a href="publications.html">All publications →</a></p>
    </div></div>
  </section>

  <section class="step" data-h="2.0" id="secTeach">
    <div class="pin"><div class="copy">
      <p class="kicker">Teaching</p>
      <h2>Courses at Rutgers</h2>
      <ul id="courses"></ul>
    </div></div>
  </section>

  <section class="step" data-h="1.6" id="secEnd">
    <div class="pin"><div class="copy">
      <p class="kicker">Get in touch</p>
      <h2>Working on a related question?</h2>
      <p class="links" id="contact"></p>
      <ul>
        <li><a id="journey" href="about-journey.html">How I got here →</a></li>
        <li><a href="publications.html">All publications →</a></li>
        <li><a href="media.html">Talks and press →</a></li>
      </ul>
      <p class="small" id="rotationNote"></p>
    </div></div>
  </section>
</main>

<button id="cue" type="button" title="Go to the next part"><span id="cueText">Scroll</span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.5 6 8.5 10 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
`;
  document.body.prepend(root);

  (() => {
    'use strict';

    /* ------------------------------------------------------------------
       Copy that comes from data.js
       ------------------------------------------------------------------ */
    const P = window.PROFILE || {}, PUBS = window.PUBLICATIONS || [], TEACH = window.TEACHING || [], PROJ = window.PROJECTS || [];
    const $ = id => document.getElementById(id);
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const swatch = (cls, text) => { const s = el('span'); s.append(el('i', cls), text); return s; };   // one entry of a colour key
    $('role').textContent = P.role || '';
    $('resHead').textContent = P.tagline || 'Research';
    TEACH.forEach(t => $('courses').append(el('li', '', t.course)));
    $('resNote').textContent = `Each circle is about to become one of my ${PUBS.length} papers.`;
    $('pointHint').textContent = matchMedia('(hover: none)').matches ? 'Tap any circle for its title.' : 'Point at any circle for its title.';
    PROJ.forEach(p => $('projects').append(el('li', '', p.title)));
    if (P.journeyUrl) $('journey').href = P.journeyUrl;
    const TH = window.__theme;   // the line every template shows: which one this is, and that a reload brings another
    if (TH) $('rotationNote').textContent = `Designed with Claude. Reload for a different template (${TH.current.name} · #${TH.current.n}/${TH.THEMES.length})`;   // no break inside the brackets
    const S = P.socials || {};
    [['Email', P.email && 'mailto:' + P.email], ['CV', P.cvUrl || S.cv], ['Google Scholar', S.scholar], ['GitHub', S.github], ['LinkedIn', S.linkedin], ['Blog', P.blog]]
      .forEach(([label, href]) => { if (!href) return; const a = el('a', '', label); a.href = href; $('contact').append(a); });

    /* ------------------------------------------------------------------
       How this page reads data.js. Nothing below names a particular paper, so papers and projects can
       be added, removed or renamed there and the page follows.

       QUESTIONS lists the groups of the map. A paper joins the first group whose `has` says yes; `has`
       is given the paper, its topic tags and its year. A paper can also say where it belongs itself,
       in data.js:    group: "AI impact"    (the start of a group's label or of a project's title).
       `project` picks the group's project out of PROJECTS by a word in its title: that project's summary
       becomes the text of the camera's stop. If a project is renamed so that the word is gone, change the
       word here; until then its papers keep their group and the project shows as a new, empty one.
       A project in PROJECTS that no group claims gets a group and a stop of its own.
       VISITS lists the camera's stops in order; groups listed together share one stop.
       Each stop names three papers: any marked   featured: true   in data.js, then the newest.
       ------------------------------------------------------------------ */
    const underReview = p => p.status === 'Under review' || !(+p.year);
    const yearOf = p => underReview(p) ? 9999 : +p.year;
    const RECENT = new Date().getFullYear() - 1;         // the "now" view lights the papers from last year on
    const GEN_AI = 2023;                                  // on older papers the `ai` tag means earlier language work
    const QUESTIONS = [
      { id: 'donation', label: 'Data donation', project: /donation/i,
        has: (p, t) => /data donation/i.test(p.title) || (t.has('whatsapp') && t.has('methods') && !t.has('misinfo') && !t.has('ai')) },
      { id: 'aiapp', label: 'AI applications', project: /AI appl/i,
        has: (p, t, y) => y >= GEN_AI && ((t.has('media') && !t.has('ai')) || /multimodal/i.test(p.title)) },
      { id: 'aiuse', label: 'AI usage', project: /AI us/i, has: (p, t, y) => y >= GEN_AI && t.has('ai') },
      { id: 'aiimpact', label: 'AI impact', project: /AI impact/i, has: () => false },      // filled only by  group: "AI impact"
      { id: 'whatsapp', label: 'WhatsApp and misinformation', project: /whatsapp|encrypt|messaging/i, has: (p, t) => t.has('whatsapp') || t.has('misinfo') },
      { id: 'polar', label: 'Polarization', project: /polari[sz]/i, has: (p, t) => t.has('polar') },
      { id: 'early', label: 'Early work',                  // before the PhD, and the systems papers written alongside it
        has: (p, t, y) => y < 2012 || (t.size === 1 && t.has('methods') && /cloud|pregel|backbone|traffic/i.test(p.title)) },
      { id: 'traces', label: 'Migration, gender gaps, health', has: () => true },          // everything else
    ];
    const VISITS = [['polar'], ['whatsapp'], ['donation'], ['aiuse', 'aiapp', 'aiimpact']];

    const begins = (text, start) => !!start && String(text || '').toLowerCase().startsWith(String(start).toLowerCase());
    function wrap(text, max) {                             // a label in lines of about `max` letters
      const lines = [];
      for (const word of String(text).split(/\s+/)) {
        const k = lines.length - 1;
        if (k >= 0 && (lines[k] + ' ' + word).length <= max) lines[k] += ' ' + word; else lines.push(word);
      }
      return lines.length > 3 ? [lines[0], lines[1], lines[2] + '…'] : lines;
    }
    let GROUPS = QUESTIONS.map(q => ({ ...q, proj: (q.project && PROJ.find(p => q.project.test(p.title))) || null, papers: [] }));
    PROJ.forEach((p, i) => {
      if (GROUPS.some(g => g.proj === p)) return;
      GROUPS.push({ id: 'project' + i, label: p.title, proj: p, has: () => false, papers: [] });
      VISITS.push(['project' + i]);
    });
    const groupNamed = text => GROUPS.find(g => g.id === text || begins(g.label, text) || (g.proj && begins(g.proj.title, text)));
    PUBS.forEach(p => {
      const t = new Set(p.topics || []), y = yearOf(p);
      ((p.group && groupNamed(p.group)) || GROUPS.find(g => g.has(p, t, y)) || GROUPS[GROUPS.length - 1]).papers.push(p);
    });
    GROUPS = GROUPS.filter(g => g.papers.length || g.proj);       // a group with no papers stays only while its project exists
    const order = new Map(PUBS.map((p, i) => [p, i]));            // data.js lists the newest first
    GROUPS.forEach(g => {
      g.papers.sort((a, b) => yearOf(a) - yearOf(b) || order.get(b) - order.get(a));
      const years = g.papers.filter(p => !underReview(p)).map(yearOf);
      g.since = years.length ? Math.min(...years) : null;
      g.lines = wrap(g.label, 20);
      g.stop = -1;
    });

    /* The camera's stops. The headline and text of each are its project's own summary in data.js. */
    const hrefOf = p => { const l = (p.links || []).find(x => /paper|chapter|thesis/i.test(x.label)) || (p.links || [])[0]; return l ? l.href : ''; };
    const firstQuestion = text => { const i = (text || '').indexOf('?'); return i < 0 ? [text || '', ''] : [text.slice(0, i + 1), text.slice(i + 1).trim()]; };
    const newestFirst = ps => ps.slice().sort((a, b) => yearOf(b) - yearOf(a) || order.get(a) - order.get(b));
    const sharedStart = titles => {                        // "AI usage", "AI impact" -> "AI"
      const words = titles.map(t => t.split(/\s+/)); let n = 0;
      while (words.every(w => n < w.length - 1 && w[n] === words[0][n])) n++;
      return words[0].slice(0, n).join(' ');
    };
    const STOPS = [], FEATURED = new Set();
    VISITS.forEach(ids => {
      const gs = ids.map(id => GROUPS.find(g => g.id === id)).filter(g => g && g.proj);
      if (!gs.length) return;
      const index = STOPS.length, lead = gs.slice().sort((a, b) => b.papers.length - a.papers.length)[0];
      const [head, rest] = firstQuestion(lead.proj.summary);
      const more = gs.filter(g => g !== lead).map(g => firstQuestion(g.proj.summary)[0]).filter(Boolean);
      const since = Math.min(...gs.map(g => g.since || Infinity));
      const kicker = (gs.length > 1 && sharedStart(gs.map(g => g.proj.title))) || lead.proj.title;
      // the three papers named here: the ones marked featured, then the newest of each group in turn
      const named = newestFirst(gs.flatMap(g => g.papers).filter(p => p.featured)).slice(0, 3), pinned = named.length > 0;
      const queues = gs.map(g => newestFirst(g.papers).filter(p => !p.featured));
      while (named.length < 3 && queues.some(q => q.length)) for (const q of queues) if (q.length && named.length < 3) named.push(q.shift());
      gs.forEach(g => { g.stop = index; });
      named.forEach(p => FEATURED.add(p));
      STOPS.push({ groups: gs, named });

      const sec = el('section', 'step stop'), pin = el('div', 'pin'), copy = el('div', 'copy'), ul = el('ul', 'papers');
      sec.dataset.h = '1.8';
      copy.append(el('p', 'kicker', kicker + (isFinite(since) ? ` · since ${since}` : '')), el('h2', 'q', head));
      (more.length ? more : [rest]).filter(Boolean).forEach(t => copy.append(el('p', 'more', t)));
      named.forEach(p => {
        const li = el('li'), a = el('a', '', p.title), href = hrefOf(p);
        if (href) { a.href = href; a.target = '_blank'; a.rel = 'noopener'; }
        li.append(a, el('span', 'yr', underReview(p) ? 'under review' : p.year)); ul.append(li);
      });
      // the key to the colours: blue for this question's papers, orange for the ones listed, dashes for those under review
      const key = el('p', 'key');
      key.append(swatch('k-blue', gs.length > 1 ? 'On these questions' : 'On this question'));
      if (named.length) key.append(swatch('k-orange', pinned ? 'Selected, listed below' : 'Newest, listed below'));
      if (gs.some(g => g.papers.some(underReview))) key.append(swatch('k-ring', 'Under review'));
      copy.append(key);
      if (named.length) copy.append(ul);
      pin.append(copy); sec.append(pin); $('secNow').before(sec);
    });
    $('nowKey').append(swatch('k-orange', `From ${RECENT} on`), swatch('k-pale', 'Earlier'));

    /* Where the groups sit on the map, in map units: oldest question first. MAP_A reads left to right and suits a
       wide space; MAP_C reads like two lines of text and suits a squarer one; MAP_B reads top to bottom and suits a
       phone. These are starting points: groups are pushed apart if papers are added until they would touch, and a
       group the tables do not know is set down beside the rest. Inside a group the papers spiral out from the oldest. */
    const MAP_A = { early: [62, 150], polar: [178, 345], traces: [305, 128], whatsapp: [425, 372], donation: [600, 140], aiapp: [575, 330], aiuse: [660, 295], aiimpact: [675, 432] };
    const MAP_C = { early: [55, 100], polar: [190, 100], traces: [370, 100], whatsapp: [80, 330], donation: [215, 300], aiuse: [330, 290], aiapp: [425, 330], aiimpact: [330, 420] };
    const MAP_B = { early: [75, 60], traces: [300, 95], polar: [118, 215], whatsapp: [322, 292], donation: [88, 372], aiuse: [215, 425], aiapp: [335, 452], aiimpact: [128, 490] };
    const STEP = 17, PAPER = 12.4, GOLD = Math.PI * (3 - Math.sqrt(5));    // spacing of the spiral, and the width of one paper's circle
    const NEXT_LABEL = 'Your question?';                                  // the label of the empty ring in the last step

    /* ------------------------------------------------------------------
       The two pictures, and what was measured in them
       ------------------------------------------------------------------ */
    const STILL = {
      src: 'assets/about-journey/stills/07-rutgers.webp', w: 1672, h: 941,
      eye: [1125.6, 203.5], eyeDist: 58.3,     // midpoint between the eyes, and the distance between them, in pixels
      screenBox: [1330, 66, 1664, 304],        // the part of the lecture slide that shot 3 ends on
    };
    const FACE = { eye: [0.4719, 0.4267], eyeDist: 0.2059 };   // the same two measurements in the portrait, as fractions of its width
    /* Circles and lines found on the slide in the still (by tools kept outside the repo):
       nodes are [x, y, group, blob size] in still pixels; edges are pairs of node indices. */
    const NET = {
      nodes: [[1401,279,0,2.2],[1363,173,0,2.2],[1371,294,0,2.2],[1364,259,0,2.2],[1511,227,0,3.2],[1398,206,0,2.2],[1383,219,0,2.2],[1444,261,0,3.2],[1413,143,0,3.2],[1441,184,0,3.2],[1398,115,0,2.2],[1501,191,0,3.2],[1519,165,0,2.2],[1451,160,0,2.2],[1495,243,0,3.2],[1505,277,0,2.2],[1471,286,0,3.2],[1531,189,0,3.2],[1474,239,0,3.2],[1425,238,0,2.2],[1514,94,0,2.2],[1432,246,0,2.2],[1531,234,0,2.2],[1464,262,0,2.2],[1460,174,0,3.2],[1534,112,0,2.2],[1445,229,0,3.2],[1430,218,0,2.2],[1529,213,0,2.2],[1446,209,0,3.2],[1489,200,0,2.2],[1499,297,0,3.2],[1404,234,0,2.2],[1487,180,0,3.2],[1455,239,0,1.5],[1446,299,0,2.2],[1517,205,0,2.2],[1498,218,0,3.2],[1490,157,0,3.2],[1365,214,0,1.5],[1494,132,0,3.2],[1454,122,0,2.2],[1465,198,0,4.4],[1462,222,0,2.2],[1519,126,0,2.2],[1425,182,0,2.2],[1427,268,0,2.2],[1503,151,0,3.2],[1504,175,0,2.2],[1415,287,0,1.5],[1404,189,0,1.5],[1424,200,0,1.5],[1471,164,0,1.5],[1473,211,0,3.2],[1520,214,0,1.0],[1481,265,0,1.5],[1495,167,0,1.5],[1482,226,0,1.5],[1570,97,1,4.4],[1530,148,1,3.2],[1450,277,1,2.2],[1581,172,1,4.4],[1622,173,1,2.2],[1568,246,1,3.2],[1444,90,1,2.2],[1633,124,1,3.2],[1655,269,1,2.2],[1646,111,1,3.2],[1554,281,1,4.4],[1609,139,1,2.2],[1650,147,1,3.2],[1520,71,1,3.2],[1434,73,1,2.2],[1527,289,1,1.5],[1634,139,1,3.2],[1613,199,1,5.6],[1615,236,1,3.2],[1553,232,1,1.5],[1466,138,1,1.5],[1628,289,1,4.4],[1639,219,1,3.2],[1596,209,1,1.5],[1602,245,1,3.2],[1632,248,1,4.4],[1593,187,1,1.5],[1643,157,1,2.2],[1648,128,1,1.5],[1529,97,1,1.5],[1541,234,1,1.0],[1650,204,1,3.2],[1636,190,1,1.5],[1577,202,1,1.5],[1470,114,1,2.2],[1594,265,1,4.4],[1618,217,1,1.0],[1544,260,1,1.0],[1567,269,1,1.5],[1623,184,1,1.0],[1649,175,1,4.4],[1636,169,1,1.0],[1621,269,1,3.2],[1595,282,1,2.2],[1571,282,1,2.2],[1626,222,1,1.0],[1618,295,1,1.0],[1588,226,1,1.0],[1477,78,1,1.5],[1646,280,1,1.0],[1638,265,1,1.0],[1516,294,1,1.5],[1642,237,1,1.0],[1552,299,1,1.0],[1643,254,1,1.0],[1606,153,1,1.0],[1656,243,1,1.0],[1633,207,1,1.5],[1579,295,1,3.2]],
      edges: [[70,86],[67,70],[75,105],[67,86],[63,105],[22,68],[22,95],[68,111],[82,93],[70,99],[68,95],[68,93],[66,108],[26,29],[63,75],[75,76],[63,93],[85,99],[75,89],[79,93],[70,98],[83,100],[93,116],[79,107],[100,101],[65,67],[108,112],[65,69],[61,75],[101,102],[101,116],[79,112],[30,37],[86,98],[77,93],[79,108],[75,80],[63,79],[82,101],[79,80],[96,102],[66,114],[68,116],[28,61],[65,86],[97,115],[68,101],[73,109],[63,82],[80,97],[30,42],[104,107],[69,74],[86,89],[94,115],[22,63],[101,108],[14,37],[90,98],[14,57],[76,100],[27,29],[110,115],[9,29],[58,65],[70,89],[97,110],[69,85],[17,36],[15,109],[31,109],[33,48],[11,14],[83,114],[114,115],[89,98],[11,37],[81,94],[73,102],[26,43],[99,105],[26,42],[91,103],[9,24],[100,108],[85,89],[61,80],[37,48],[96,108],[82,116],[81,98],[97,105],[18,23],[14,48],[62,110],[24,53],[67,98],[81,91],[9,42],[81,82],[100,105],[82,105],[12,59],[18,55],[59,69],[112,115],[15,102],[62,69],[31,102],[80,83],[14,18],[33,42],[42,55],[33,36],[33,38],[11,53],[26,53],[42,57],[54,91],[9,45],[14,26],[47,48],[11,59],[102,111],[70,97],[11,33],[69,115],[13,24],[11,30],[91,94],[7,29],[26,30],[28,91],[33,40],[30,38],[54,95],[9,47],[29,43],[13,53],[19,43],[34,43],[13,57],[4,36],[81,97],[4,34],[58,86],[111,116],[81,103],[59,61],[76,96],[9,38],[53,56],[24,47],[27,34],[58,71],[17,59],[20,44],[37,91],[30,43],[36,95],[38,40],[18,24],[24,29],[4,28],[4,21],[71,87],[25,71],[15,73],[5,18],[18,27],[12,47],[22,53],[40,47],[28,36],[23,57],[64,92],[4,22],[34,56],[20,87],[23,34],[36,52],[16,34],[57,109],[20,25],[40,59],[16,60],[22,37],[16,46],[20,71],[58,87],[28,77],[40,41],[7,23],[7,19],[41,92],[31,46],[25,87],[20,106],[4,38],[12,38],[46,60],[17,28],[40,92],[16,55],[31,60],[13,27],[25,58],[7,21],[7,43],[17,48],[54,55],[13,19],[15,31],[16,23],[19,27],[64,72],[41,78],[58,61],[35,49],[41,64],[44,47],[16,31],[21,46],[7,46],[27,51],[35,57],[23,35],[0,49],[1,39],[2,0],[3,2],[6,39],[8,10],[32,19],[50,5],[84,61],[88,77],[113,69]],
    };
    const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    const ORANGE = rgb('#f47230'), BLUE = rgb('#257de0'), SURFACE = rgb('#faf9f5'), LINK = rgb('#9a988f');
    const SLATE = rgb('#4a5a70'), PALE = rgb('#d9d6cb'), INK = rgb('#22211d');     // a paper on the map before any question is picked out, and one outside the question in view

    /* Scroll position, in screen heights, where the photo fades and leaves its dots. Every later move takes its
       position from the sections (see buildTimeline). */
    const TL = { cover: [0.02, 0.26] };

    /* ------------------------------------------------------------------
       Setup
       ------------------------------------------------------------------ */
    const canvas = $('gl'), photo = $('photo'), main = $('main');
    const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true });
    const maxPoint = gl ? gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1] : 64;   // the largest dot this graphics card will draw
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const query = new URLSearchParams(location.search);
    const forced = query.get('p');                  // ?p=1.75 freezes the timeline there
    const colsOverride = +query.get('cols') || 0;   // ?cols=200 tries a coarser or finer dot grid
    const hoverForced = query.get('hover');         // ?hover=12 shows the title of paper 12, for screenshots

    const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
    const lerp = (a, b, t) => a + (b - a) * t;
    const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const tint = (c, k) => c.map((v, i) => lerp(v, SURFACE[i], k));
    function rngFrom(seed) {                        // fixed seeds keep the layout stable across resizes
      let a = seed >>> 0;
      return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    }
    const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
    function pixels(img, w, h) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high';
      x.drawImage(img, 0, 0, w, h);
      return x.getImageData(0, 0, w, h).data;
    }

    /* ------------------------------------------------------------------
       Layout and cameras.
       Every dot has a fixed cell on a grid laid over the classroom photograph. A camera says where a cell
       lands on screen: screen = offset + scale * cell. camFace puts the cells around his face in the
       photograph where the portrait is, and those dots take the portrait's colours; camWide shows the whole
       photograph, for the teaching step. camScreen only sizes and places the network, which was traced
       from the lecture slide in the photograph.
       ------------------------------------------------------------------ */
    let W = 0, H = 0, vh = 1, dpr = 1, L = null, M = null, steps = [], HEIGHTS = [], TOPS = [], MV = [], SEC = {};
    let camFace, camWide, camScreen, winFace, winWide, winScreen;
    function layout() {
      W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
      const wide = W >= 860;
      const FW = wide ? Math.min(W * 0.56, H * 0.70 * 16 / 9) : Math.min(W * 0.94, H * 0.664), FH = FW * 9 / 16;
      const cols = colsOverride || clamp(Math.round(FW / 2.45), 140, 300), rows = Math.round(cols * 9 / 16);   // about one dot every 2.5 px at any window size
      const pitch = FW / cols;                       // distance between neighbouring dots on screen, in every shot
      const GW = cols * 4, GH = rows * 4;            // the photograph's own grid: four times finer than the wide shot needs
      const kx = GW / STILL.w, ky = GH / STILL.h;    // still pixels -> grid cells
      const s0 = pitch, s1 = pitch / 4;              // close-up and wide scale, in screen pixels per grid cell
      const d = STILL.eyeDist * kx * s0 / FACE.eyeDist;   // portrait size at which both faces are the same size
      const cx = wide ? W * 0.68 : W * 0.5, cy = wide ? H * 0.52 : Math.max(H * 0.27, d / 2 + 56);
      L = { wide, cols, rows, FW, FH, cx, cy, pitch, GW, GH, kx, ky, s0, s1, d };

      const eyeW = [STILL.eye[0] * kx, STILL.eye[1] * ky];
      const eyeS = [cx + (FACE.eye[0] - 0.5) * d, cy + (FACE.eye[1] - 0.5) * d];
      camFace = { s: s0, ox: eyeS[0] - s0 * eyeW[0], oy: eyeS[1] - s0 * eyeW[1] };     // his eyes sit where the portrait's eyes are
      camWide = { s: s1, ox: cx - FW / 2, oy: cy - FH / 2 };                           // the whole photograph
      const [x0, y0, x1, y1] = STILL.screenBox;
      camScreen = { s: s0, ox: cx - s0 * (x0 + x1) / 2 * kx, oy: cy - s0 * (y0 + y1) / 2 * ky };   // the slide behind him
      // the part of the screen that shows dots: half-width, half-height, corner radius, and how ragged its edge is
      winFace = { hx: d / 2, hy: d / 2, r: d / 2, f: 1.5 };
      winWide = { hx: FW / 2, hy: FH / 2, r: FW * 0.03, f: FW * 0.05 };
      winScreen = { hx: (x1 - x0) * kx * s0 / 2, hy: (y1 - y0) * ky * s0 / 2, r: FW * 0.05, f: FW * 0.04 };

      Object.assign(photo.style, { left: (cx - d / 2) + 'px', top: (cy - d / 2) + 'px', width: d + 'px', height: d + 'px' });
      if (steps.length) vh = forced !== null ? H : steps[0].offsetHeight / HEIGHTS[0];
      M = buildMap();
    }

    /* The map of papers: a place for every paper, and a camera for the overview and for each question. */
    function labelParts(g, tall) {
      return { main: g.lines, sub: g.papers.length ? (tall || !g.since ? null : 'since ' + g.since) : 'no papers yet' };
    }
    const ruler = document.createElement('canvas').getContext('2d');
    /* The cheapest one-to-one pairing of n rows with m >= n columns (the Hungarian method). Returns, for each row, its column. */
    function assign(n, m, cost) {
      const u = new Float64Array(n + 1), v = new Float64Array(m + 1), p = new Int32Array(m + 1), way = new Int32Array(m + 1);
      for (let i = 1; i <= n; i++) {
        p[0] = i; let j0 = 0;
        const minv = new Float64Array(m + 1).fill(Infinity), used = new Uint8Array(m + 1);
        do {
          used[j0] = 1; const i0 = p[j0]; let delta = Infinity, j1 = 0;
          for (let j = 1; j <= m; j++) if (!used[j]) {
            const cur = cost(i0 - 1, j - 1) - u[i0] - v[j];
            if (cur < minv[j]) { minv[j] = cur; way[j] = j0; }
            if (minv[j] < delta) { delta = minv[j]; j1 = j; }
          }
          for (let j = 0; j <= m; j++) if (used[j]) { u[p[j]] += delta; v[j] -= delta; } else minv[j] -= delta;
          j0 = j1;
        } while (p[j0] !== 0);
        do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
      }
      const out = new Int32Array(n);
      for (let j = 1; j <= m; j++) if (p[j]) out[p[j] - 1] = j - 1;
      return out;
    }
    function buildMap() {
      // the part of the screen the map may use: beside the text on a wide screen, above it on a narrow one.
      // On a narrow screen the text cards differ in height, so the whole map and the close-ups each get their own space.
      const cardH = sel => Math.max(0, ...[...main.querySelectorAll(sel)].map(c => c.offsetHeight));
      const above = sel => { const bottom = Math.min(H * 0.66, H * 0.95 - cardH(sel) - 14); return { cx: W / 2, cy: 50 + (bottom - 50) / 2, hx: W / 2 - 8, hy: Math.max(110, (bottom - 50) / 2) }; };
      const beside = { cx: L.cx, cy: L.cy, hx: Math.min(L.cx - (W * 0.06 + Math.min(416, W * 0.30) + 30), W - L.cx - 22), hy: Math.min(L.cy - 62, H - L.cy - 34) };
      const box = L.wide ? beside : above('#secMap .copy, #secNow .copy'), boxStop = L.wide ? beside : above('.step.stop .copy');
      const boxEnd = L.wide ? beside : above('#secEnd .copy');

      // cameras: {x, y} is the map point at the middle of `box`, z is screen pixels per map unit
      GROUPS.forEach(g => { g.r = g.papers.length ? STEP * 0.62 * Math.sqrt(g.papers.length - 0.5) + PAPER / 2 : 11 + PAPER / 2; });
      const label = (g, tall) => {                   // a label's half-width and height in pixels, measured the way the page will draw it
        const lp = labelParts(g, tall), px = L.wide ? 13 : 12;
        const wide = (t, size, weight) => { ruler.font = `${weight} ${size}px Inter, system-ui, sans-serif`; return ruler.measureText(t).width; };
        return { hw: Math.max(...lp.main.map(t => wide(t, px, 500)), lp.sub ? wide(lp.sub, px - 1, 400) : 0) / 2 + 3, h: 1.3 * (px * lp.main.length + (lp.sub ? px - 1 : 0)) + 9 };
      };
      const frame = (gs, labelled, fill, zMax, bx, tall) => {
        let cam = { x: 0, y: 0, z: 1 };
        for (let pass = 0; pass < 3; pass++) {       // label sizes are in screen pixels, so the fit settles over a few passes
          let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
          for (const g of gs) {
            const lb = labelled ? label(g, tall) : { hw: 0, h: 0 }, hw = Math.max(g.r, lb.hw / cam.z);
            x0 = Math.min(x0, g.c[0] - hw); x1 = Math.max(x1, g.c[0] + hw);
            y0 = Math.min(y0, g.c[1] - g.r); y1 = Math.max(y1, g.c[1] + g.r + lb.h / cam.z);
          }
          cam = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Math.min(2 * bx.hx * fill / (x1 - x0), 2 * bx.hy * fill / (y1 - y0), zMax) };
        }
        // y1 is where this camera's circles fade out above the text card
        return { x: cam.x - (bx.cx - box.cx) / cam.z, y: cam.y - (bx.cy - box.cy) / cam.z, z: cam.z, y1: L.wide ? 1e5 : bx.cy + bx.hy + 26 };
      };

      // Centres for one arrangement: the table's, then pushed apart until no group or label touches another, so the
      // map still works when a group grows. `z` is the zoom the labels are measured at: their size is fixed in pixels.
      const settle = (C, tall, z) => {
        let moved = 0;
        const pts = GROUPS.map(g => C[g.id] ? C[g.id].slice() : null), set = pts.filter(Boolean);
        const xa = Math.min(...set.map(p => p[0])) - 40, xb = Math.max(...set.map(p => p[0])) + 40, ya = Math.min(...set.map(p => p[1])) - 40, yb = Math.max(...set.map(p => p[1])) + 70;
        GROUPS.forEach((g, i) => {                    // a group the table does not know: into the widest gap
          if (pts[i]) return;
          let spot = [70 * i, 45 * (i % 3)], room = -Infinity;
          for (let y = ya; y <= yb; y += 15) for (let x = xa; x <= xb; x += 15) {
            let gap = Infinity;
            GROUPS.forEach((h, j) => { if (pts[j]) gap = Math.min(gap, Math.hypot(pts[j][0] - x, pts[j][1] - y) - h.r - (y > pts[j][1] ? 26 : 0)); });   // labels hang below
            if (gap > room) { room = gap; spot = [x, y]; }
          }
          pts[i] = spot;
        });
        const lbs = GROUPS.map(g => label(g, tall));
        const rect = i => { const top = pts[i][1] + GROUPS[i].r + 5 / z; return [pts[i][0] - lbs[i].hw / z, top, pts[i][0] + lbs[i].hw / z, top + (lbs[i].h - 7) / z]; };
        for (let pass = 0; pass < 150; pass++) {
          let busy = false;
          for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
            let px = 0, py = 0;                         // how far j has to move away from i
            const dx = pts[j][0] - pts[i][0], dy = pts[j][1] - pts[i][1], dist = Math.hypot(dx, dy) || 1e-6;
            const need = GROUPS[i].r + GROUPS[j].r + 8;
            if (dist < need) { px += dx / dist * (need - dist); py += dy / dist * (need - dist); }
            for (const [a, b, sign] of [[i, j, 1], [j, i, -1]]) {      // a's label against b's circles
              const [x0, y0, x1, y1] = rect(a), nx = clamp(pts[b][0], x0, x1), ny = clamp(pts[b][1], y0, y1);
              let ex = pts[b][0] - nx, ey = pts[b][1] - ny;
              const e = Math.hypot(ex, ey), rb = GROUPS[b].r + 2 / z;
              if (e >= rb) continue;
              if (e < 1e-6) { ex = 0; ey = 1; } else { ex /= e; ey /= e; }
              px += sign * ex * (rb - e); py += sign * ey * (rb - e);
            }
            const A = rect(i), B = rect(j), ox = Math.min(A[2], B[2]) - Math.max(A[0], B[0]), oy = Math.min(A[3], B[3]) - Math.max(A[1], B[1]);
            if (ox > 0 && oy > 0) { if (ox < oy) px += (dx < 0 ? -1 : 1) * (ox + 2 / z); else py += (dy < 0 ? -1 : 1) * (oy + 2 / z); }   // label against label
            if (!px && !py) continue;
            busy = true; moved += Math.hypot(px, py);
            pts[i][0] -= px / 2; pts[i][1] -= py / 2; pts[j][0] += px / 2; pts[j][1] += py / 2;
          }
          if (!busy) break;
        }
        return { pts, moved };
      };
      // try each arrangement in this space and keep the one whose labels stay clear, then the one that shows the papers largest
      const tried = [MAP_A, MAP_C, MAP_B].map(C => {
        const tall = C === MAP_B;
        let cam = { z: 1 }, moved = 0;
        for (let pass = 0; pass < 8; pass++) {       // the zoom depends on the arrangement and the arrangement on the zoom
          const before = cam.z, st = settle(C, tall, Math.max(0.4, cam.z * 0.94)); moved = st.moved;   // the floor stops a crowded map from pushing itself apart without end
          GROUPS.forEach((g, i) => { g.c = st.pts[i]; });
          cam = frame(GROUPS, true, 1, 1.8, box, tall);
          if (pass && Math.abs(cam.z - before) < 0.012 * before) break;
        }
        const z = cam.z, centres = GROUPS.map(g => g.c);
        const rects = GROUPS.map(g => { const lb = label(g, tall), top = (g.c[1] + g.r) * z + 5; return { x0: g.c[0] * z - lb.hw, x1: g.c[0] * z + lb.hw, y0: top, y1: top + lb.h - 7 }; });
        let clash = 0;
        rects.forEach((a, i) => GROUPS.forEach((g, j) => {
          if (i === j) return;
          const b = rects[j];
          if (j > i && a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) clash++;              // label against label
          const gx = g.c[0] * z, gy = g.c[1] * z;
          if (Math.hypot(clamp(gx, a.x0, a.x1) - gx, clamp(gy, a.y0, a.y1) - gy) < g.r * z - 0.5) clash++;   // label against another group's circles
        }));
        return { centres, tall, cam, clash, moved };
      });
      const best = tried.slice().sort((a, b) => a.clash - b.clash || b.cam.z - a.cam.z)[0];
      const tall = best.tall, slots = [];
      GROUPS.forEach((g, i) => {
        g.c = best.centres[i];
        g.papers.forEach((p, k) => {
          const r = STEP * 0.62 * Math.sqrt(k + 0.5), a = k * GOLD + 1;
          slots.push({ x: g.c[0] + r * Math.cos(a), y: g.c[1] + r * Math.sin(a), g, p, stop: g.stop, ring: underReview(p), recent: yearOf(p) >= RECENT, feat: FEATURED.has(p), node: -1 });
        });
      });
      const rings = GROUPS.filter(g => !g.papers.length).flatMap(g => [0, 1, 2].map(i => ({ x: g.c[0] + 11 * Math.cos(i * 2.1 + 0.4), y: g.c[1] + 11 * Math.sin(i * 2.1 + 0.4), stop: g.stop })));

      // The empty ring of the last step, with its label: in the open place that costs the map's camera the least zoom,
      // clear of every circle and label, and as far from them as that allows.
      const z0 = best.cam.z, NEXT = { lines: [NEXT_LABEL], papers: [null], since: null, r: PAPER * 1.25 };
      const rectOf = (c, r, lb) => [c[0] - lb.hw / z0, c[1] + r + 5 / z0, c[0] + lb.hw / z0, c[1] + r + (lb.h - 2) / z0];
      const gRects = GROUPS.map(g => rectOf(g.c, g.r, label(g, tall))), lbN = label(NEXT, tall);
      const toRect = (x, y, R) => Math.hypot(x - clamp(x, R[0], R[2]), y - clamp(y, R[1], R[3]));
      const extent = rs => [Math.min(...rs.map(R => R[0])), Math.min(...rs.map(R => R[1])), Math.max(...rs.map(R => R[2])), Math.max(...rs.map(R => R[3]))];
      const span = extent(GROUPS.map((g, i) => [Math.min(g.c[0] - g.r, gRects[i][0]), g.c[1] - g.r, Math.max(g.c[0] + g.r, gRects[i][2]), gRects[i][3]]));
      const fit = R => Math.min(2 * boxEnd.hx / (R[2] - R[0]), 2 * boxEnd.hy / (R[3] - R[1])), fit0 = fit(span);
      let next = null, cost = Infinity;
      for (let y = span[1] - 70; y <= span[3] + 20; y += 5) for (let x = span[0] - 70; x <= span[2] + 70; x += 5) {
        const R = rectOf([x, y], NEXT.r, lbN);
        let room = Infinity;
        GROUPS.forEach((g, i) => {
          const S = gRects[i];
          room = Math.min(room, Math.hypot(g.c[0] - x, g.c[1] - y) - g.r - NEXT.r, toRect(g.c[0], g.c[1], R) - g.r, toRect(x, y, S) - NEXT.r);
          if (R[0] < S[2] && S[0] < R[2] && R[1] < S[3] && S[1] < R[3]) room = -1;
        });
        if (room < 10 / z0) continue;
        const c = (fit0 / fit(extent([span, [x - NEXT.r, y - NEXT.r, x + NEXT.r, y + NEXT.r], R])) - 1) * 100 - Math.min(room * z0, 40) / 40;
        if (c < cost) { cost = c; next = { x, y, r: NEXT.r }; }
      }
      if (!next) next = { x: span[2] + 40, y: (span[1] + span[3]) / 2, r: NEXT.r };
      const camEnd = frame([...GROUPS, { ...NEXT, c: [next.x, next.y] }], true, 1, 1.8, boxEnd, tall);

      // which circle of the network becomes which paper: the pairing with the least total travel on screen, so the
      // network splits into the groups with no two paths crossing (when there are more papers than circles, or fewer,
      // the papers left over are played by dots of the lines)
      const C0 = best.cam;
      const nodeXY = NET.nodes.map(([x, y]) => [camScreen.ox + L.s0 * (x + 0.5) * L.kx, camScreen.oy + L.s0 * (y + 0.5) * L.ky]);
      const slotXY = slots.map(s => [box.cx + (s.x - C0.x) * C0.z, box.cy + (s.y - C0.y) * C0.z]);
      const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
      if (nodeXY.length <= slotXY.length) assign(nodeXY.length, slotXY.length, (i, j) => d2(nodeXY[i], slotXY[j])).forEach((j, i) => { slots[j].node = i; });
      else assign(slotXY.length, nodeXY.length, (i, j) => d2(slotXY[i], nodeXY[j])).forEach((j, i) => { slots[i].node = j; });

      const zCap = Math.min(best.cam.z * 3.1, (maxPoint / dpr - 2) / PAPER);
      const cams = [best.cam, ...STOPS.map((s, i) => { const gs = GROUPS.filter(g => g.stop === i); return frame(gs, gs.length > 1, 0.8, zCap, boxStop, tall); })];
      // circles and labels fade out where the text is: to its right on a wide screen (clipX), above it on a narrow one (each camera's y1)
      return { box, tall, clash: best.clash, moved: best.moved, tried: tried.map(t => [t.clash, +t.cam.z.toFixed(2), Math.round(t.moved)]), slots, rings, cams, next, camEnd, clipX: L.wide ? box.cx - box.hx - 30 : -1e5 };
    }
    layout();
    if (!gl) { location.replace('index.html?theme=2'); return; }     // no WebGL: the standard site has everything this page has

    /* The map's camera between two views: a zoom about one fixed point, where the scale changes by equal ratios.
       Between two close-ups there is no zoom to speak of, so the camera pans evenly and backs off a little on the way. */
    function mapCamAt(A, B, u) {
      const ln = Math.log(B.z / A.z), z = A.z * Math.exp(ln * u);
      const k = Math.abs(ln) > 0.3 ? (z - A.z) / (B.z - A.z) : u;
      const ox = lerp(-A.x * A.z, -B.x * B.z, k), oy = lerp(-A.y * A.z, -B.y * B.z, k);
      const dip = 1 - 0.28 * Math.sin(Math.PI * u) * clamp(1 - Math.abs(ln) / 0.6, 0, 1);
      return { x: -ox / z, y: -oy / z, z: z * dip, y1: lerp(A.y1, B.y1, u) };
    }
    /* Distance from a screen point to the window's edge: negative inside. The shader has the same formula. */
    function edgeDist(px, py, w) {
      const qx = Math.abs(px - L.cx) - (w.hx - w.r), qy = Math.abs(py - L.cy) - (w.hy - w.r);
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - w.r;
    }
    /* Everything the picture depends on, for one scroll position. Each move happens while one section's text
       scrolls out and the next scrolls in: the portrait condenses into the network, the network regroups into the
       map, the camera stops at each question, the papers from last year on light up, each paper opens into its part
       of the classroom photo, and the photo closes back into the papers, leaving a few dots that become one new empty ring. */
    function sceneAt(p) {
      const u = i => smooth(MV[i][0], MV[i][1], p), n = STOPS.length, C = M.cams;
      const lin = i => clamp((p - MV[i][0]) / (MV[i][1] - MV[i][0]), 0, 1);   // the regroupings ease dot by dot in the shader
      const s = { cover: 1 - smooth(TL.cover[0], TL.cover[1], p), net: lin(SEC.res), map: lin(SEC.map), mcam: C[0], focus: [0, 0, 0], lit: 0, now: 0, teach: 0, end: 0 };
      // in the last step the classroom photo closes back into the papers (teach runs back to 0) while the camera moves
      if (p >= MV[SEC.end][0]) { const e = lin(SEC.end); Object.assign(s, { mcam: mapCamAt(C[0], M.camEnd, smooth(0.15, 0.9, e)), focus: [n - 1, n - 1, 0], lit: 1, now: 1, teach: clamp(1 - 1.35 * e, 0, 1), end: e }); }
      else if (p >= MV[SEC.teach][0]) Object.assign(s, { focus: [n - 1, n - 1, 0], lit: 1, now: 1, teach: lin(SEC.teach) });
      else if (p >= MV[SEC.now][0]) Object.assign(s, { mcam: mapCamAt(C[n], C[0], u(SEC.now)), focus: [n - 1, n - 1, 0], lit: 1, now: u(SEC.now) });
      else if (p >= MV[SEC.map + 1][0]) {
        let k = 0; while (k + 1 < n && p >= MV[SEC.map + 2 + k][0]) k++;     // stop k is the one being reached or held
        const uu = u(SEC.map + 1 + k);
        Object.assign(s, { mcam: mapCamAt(C[k], C[k + 1], uu), focus: [Math.max(k - 1, 0), k, k ? uu : 1], lit: k ? 1 : uu });
      }
      return s;
    }

    /* ------------------------------------------------------------------
       Which dots exist: every cell under the portrait in the close-up (marked 1), and one cell in sixteen
       across the whole photograph, which is as many as the wide view of the teaching step shows (marked 2).
       ------------------------------------------------------------------ */
    function neededCells() {
      const { GW, GH } = L, need = new Uint8Array(GW * GH);
      const mark = (cam, w, every, bit) => {
        const m = 0.45 * w.f + 2;
        const i0 = Math.max(0, Math.floor((L.cx - w.hx - m - cam.ox) / cam.s)), i1 = Math.min(GW - 1, Math.ceil((L.cx + w.hx + m - cam.ox) / cam.s));
        const j0 = Math.max(0, Math.floor((L.cy - w.hy - m - cam.oy) / cam.s)), j1 = Math.min(GH - 1, Math.ceil((L.cy + w.hy + m - cam.oy) / cam.s));
        for (let j = Math.ceil(j0 / every) * every; j <= j1; j += every) for (let i = Math.ceil(i0 / every) * every; i <= i1; i += every) {
          if (edgeDist(cam.ox + cam.s * (i + 0.5), cam.oy + cam.s * (j + 0.5), w) <= m) need[j * GW + i] |= bit;
        }
      };
      mark(camFace, winFace, 1, 1);
      mark(camWide, winWide, 4, 2);
      return need;
    }

    /* ------------------------------------------------------------------
       The network the slide turns into: circles where the slide has glowing blobs, lines where it has lines.
       ------------------------------------------------------------------ */
    function networkTargets() {
      const k = clamp(winScreen.hx / 286, 0.6, 1.4), targets = [];   // circle and line sizes follow the size of the picture
      const nodes = NET.nodes.map(([x, y, g, r]) => ({
        x: camScreen.ox + L.s0 * (x + 0.5) * L.kx, y: camScreen.oy + L.s0 * (y + 0.5) * L.ky,
        g, size: clamp(4 + 3.2 * r, 6, 18) * k,
      }));
      nodes.forEach(n => targets.push({ x: n.x, y: n.y, col: n.g === 0 ? ORANGE : BLUE, size: n.size }));
      const lineCol = [tint(ORANGE, 0.55), tint(BLUE, 0.55)], crossCol = tint(LINK, 0.25);
      const step = Math.max(2.8, 3.4 * k), dot = clamp(1.5 * k, 1.1, 1.7);
      NET.edges.forEach(([a, b]) => {
        const A = nodes[a], B = nodes[b], len = Math.hypot(B.x - A.x, B.y - A.y);
        const from = A.size / 2 + step * 0.9, to = len - B.size / 2 - step * 0.9, n = Math.floor((to - from) / step) + 1;
        if (to <= from) return;
        const col = A.g === B.g ? lineCol[A.g] : crossCol;
        for (let m = 0; m < n; m++) {
          const t = (n === 1 ? (from + to) / 2 : lerp(from, to, m / (n - 1))) / len;
          const x = lerp(A.x, B.x, t), y = lerp(A.y, B.y, t);
          if (nodes.some(nd => Math.hypot(nd.x - x, nd.y - y) < nd.size / 2 + dot)) continue;   // a line passing behind another circle stays hidden
          const end = t < 0.5 ? A : B;              // the circle this dot grows out of, and goes back into when the lines pull in
          targets.push({ x, y, col, size: dot, to: [end.x, end.y], end: t < 0.5 ? a : b, along: 2 * Math.min(t, 1 - t) });
        }
      });
      return { nodes, targets };
    }

    /* ------------------------------------------------------------------
       Build every dot for the current window size
       ------------------------------------------------------------------ */
    let N = 0, still = null, info = {};
    const tone = (c, l0) => Math.pow(clamp(((l0 + (c - l0) * 1.2) - 0.5) * 1.18 + 0.5, 0, 1), 1.12);   // a little more colour and contrast, since the page shows between dots
    function buildDots() {
      const { GW, GH, cols, rows, s0, cx, cy, d, pitch } = L;
      const coarse = pixels(still, cols, rows);
      const G = Math.round(d / pitch), port = pixels(photo, G, G);
      const need = neededCells();
      N = 0; for (let k = 0; k < need.length; k++) if (need[k]) N++;

      const world = new Float32Array(N * 2), meta = new Float32Array(N * 3);
      const aStill = new Uint8Array(N * 4), aPort = new Uint8Array(N * 4), netPos = new Float32Array(N * 4), aNet = new Uint8Array(N * 4);
      const mapPos = new Float32Array(N * 4), kind = new Uint8Array(N * 4);     // the dot's part after the network: see the shader
      const wide = new Uint8Array(N);                                         // 1 for a dot of the classroom photo
      const rng = rngFrom(11), byte = v => Math.round(clamp(v, 0, 1) * 255);
      const net = networkTargets(), T = net.targets;

      /* The portrait streams into the network. Every dot of the portrait that shows spirals into the circle nearest to it
         (its basin). One dot of each basin plays the circle, and some play the dots of the lines leaving that circle: they
         go into the circle with the others, then travel out along the line, so the lines grow out of the circles. */
      const nodes = net.nodes, nNodes = nodes.length;
      const basin = Array.from({ length: nNodes }, () => []);
      const lead = new Int32Array(T.length).fill(-1), gatherOf = new Int32Array(N).fill(-1), seen = [], idx = new Int32Array(GW * GH).fill(-1);
      const fxOf = new Float32Array(N), fyOf = new Float32Array(N);

      let k = 0;
      for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
        const nd = need[j * GW + i]; if (!nd) continue;
        const r1 = rng(), r2 = rng();
        idx[j * GW + i] = k;
        world[k * 2] = i + 0.5; world[k * 2 + 1] = j + 0.5;
        meta[k * 3] = 0; meta[k * 3 + 1] = r1; meta[k * 3 + 2] = r2;

        if (nd & 2) {          // a dot of the classroom photo: its colour there, and darker places get larger dots
          wide[k] = 1;
          const o = ((j >> 2) * cols + (i >> 2)) * 4;
          let r = coarse[o] / 255, g = coarse[o + 1] / 255, b = coarse[o + 2] / 255;
          const l0 = luma(r, g, b); r = tone(r, l0); g = tone(g, l0); b = tone(b, l0);
          aStill[k * 4] = byte(r); aStill[k * 4 + 1] = byte(g); aStill[k * 4 + 2] = byte(b); aStill[k * 4 + 3] = byte((0.80 + 0.34 * (1 - luma(r, g, b))) / 2);
        }
        if (nd & 1) {          // a dot of the portrait: its colour there
          const fx = camFace.ox + s0 * (i + 0.5), fy = camFace.oy + s0 * (j + 0.5);
          const pu = clamp((fx - (cx - d / 2)) / d, 0, 0.9999), pv = clamp((fy - (cy - d / 2)) / d, 0, 0.9999);
          const po = (Math.floor(pv * G) * G + Math.floor(pu * G)) * 4;
          aPort[k * 4] = port[po]; aPort[k * 4 + 1] = port[po + 1]; aPort[k * 4 + 2] = port[po + 2];
          aPort[k * 4 + 3] = byte((0.5 + 0.58 * (1 - luma(port[po] / 255, port[po + 1] / 255, port[po + 2] / 255))) / 2);
          fxOf[k] = fx; fyOf[k] = fy;
          if (smooth(0, winFace.f, (r1 - 0.5) * winFace.f * 0.9 - edgeDist(fx, fy, winFace)) > 0.02) {
            seen.push(k);
            let best = 0, bd = Infinity;               // the nearest circle, measured to its edge, so big circles draw from further
            for (let c = 0; c < nNodes; c++) { const dd = Math.hypot(nodes[c].x - fx, nodes[c].y - fy) - nodes[c].size / 2; if (dd < bd) { bd = dd; best = c; } }
            basin[best].push(k); gatherOf[k] = best;
          }
        }
        k++;
      }
      // who plays what: the dot of a basin nearest to the circle plays it; for each dot of a line, the dot of the line's
      // circle nearest to it. A dot the classroom photo needs later is avoided where another will do.
      const taken = new Uint8Array(N), role = new Float32Array(N), lineOf = new Int32Array(N).fill(-1);
      const pick = (list, x, y) => {
        let best = -1, bd = Infinity;
        for (const m of list) { if (taken[m]) continue; const dd = (fxOf[m] - x) ** 2 + (fyOf[m] - y) ** 2 + (wide[m] ? 16 * pitch * pitch : 0); if (dd < bd) { bd = dd; best = m; } }
        return best;
      };
      let orphans = 0;
      for (let q = 0; q < T.length; q++) {
        const c = q < nNodes ? q : T[q].end;
        let m = pick(basin[c], T[q].x, T[q].y);
        if (m < 0) { orphans++; m = pick(seen, T[q].x, T[q].y); }    // the basin ran out: the nearest free dot anywhere
        if (m < 0) continue;
        taken[m] = 1; lead[q] = m; gatherOf[m] = c;
        role[m] = q < nNodes ? 1 : 2 + 0.99 * T[q].along; if (q >= nNodes) lineOf[m] = q;
      }
      for (const m of seen) {
        const c = gatherOf[m], q = lead[c] === m ? c : -1, n = nodes[c];
        const t = lineOf[m] >= 0 ? T[lineOf[m]] : null;
        const end = t || n;                          // where the dot ends up: its circle, or its place on a line
        netPos[m * 4] = end.x - cx; netPos[m * 4 + 1] = end.y - cy;
        netPos[m * 4 + 2] = n.x - cx; netPos[m * 4 + 3] = n.y - cy;
        const col = t ? t.col : (n.g === 0 ? ORANGE : BLUE);
        aNet[m * 4] = byte(col[0]); aNet[m * 4 + 1] = byte(col[1]); aNet[m * 4 + 2] = byte(col[2]);
        aNet[m * 4 + 3] = t ? byte(t.size / 24) : q >= 0 ? byte(n.size / 24) : 0;
        meta[m * 3] = role[m];
      }

      /* After the network. Each circle of the network is one paper and moves to that paper's place on the map (kind 1).
         The dots of the lines go back into the nearer circle (kind 2), except a few that stay as the empty rings of a
         question with no papers yet (kind 3), or as papers when there are more papers than circles. The dots of the
         classroom photo wait inside the papers until the teaching step (kind 4), and a few of them draw the empty
         ring of the last step (kind 6). */
      const cast = (m, kd, stop, flags, x, y) => { kind[m * 4] = kd; kind[m * 4 + 1] = stop < 0 ? 255 : stop; kind[m * 4 + 2] = flags; mapPos[m * 4] = x; mapPos[m * 4 + 1] = y; };
      const lineLeads = [];
      for (let q = 0; q < T.length; q++) {
        const m = lead[q]; if (m < 0) continue;
        if (q < nNodes) cast(m, 2, -1, 0, T[q].x - cx, T[q].y - cy);          // a circle with no paper would shrink where it is
        else { cast(m, 2, -1, 0, T[q].to[0] - cx, T[q].to[1] - cy); lineLeads.push(q); }
      }
      const flagsOf = s => (s.ring ? 1 : 0) | (s.recent ? 2 : 0) | (s.feat ? 4 : 0);
      const spare = [];                              // papers beyond the number of circles, then the empty rings: played by line dots
      M.slots.forEach(s => { const m = s.node >= 0 ? lead[s.node] : -1; if (m >= 0) cast(m, 1, s.stop, flagsOf(s), s.x, s.y); else spare.push({ s, kd: 1, flags: flagsOf(s) }); });
      M.rings.forEach(s => spare.push({ s, kd: 3, flags: 1 | 2 }));
      const far = q => M.tall ? T[q].y + 0.25 * T[q].x : T[q].x + 0.25 * T[q].y;
      lineLeads.sort((a, b) => far(b) - far(a));
      const every = clamp(Math.floor(lineLeads.length / Math.max(1, spare.length)), 1, 7);
      spare.forEach((sp, i) => { const q = lineLeads[i * every]; if (q !== undefined) cast(lead[q], sp.kd, sp.s.stop, sp.flags, sp.s.x, sp.s.y); });

      // A dot the photo needs may already play a circle or line of the network: a free neighbour in the portrait stands in for it,
      // a quarter of a dot's width away in the photo, so the face in the photo has no holes.
      const around = [];
      for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) if (di || dj) around.push([di, dj]);
      around.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
      for (let m = 0; m < N; m++) {
        if (!wide[m] || !kind[m * 4]) continue;
        const i = world[m * 2] - 0.5, j = world[m * 2 + 1] - 0.5;
        for (const [di, dj] of around) {
          if (i + di < 0 || i + di >= GW || j + dj < 0 || j + dj >= GH) continue;
          const n = idx[(j + dj) * GW + i + di];
          if (n >= 0 && !kind[n * 4] && !wide[n]) { aStill.copyWithin(n * 4, m * 4, m * 4 + 4); wide[n] = 1; wide[m] = 0; break; }
        }
      }

      /* The teaching step: squeeze the map into the photo's frame and give each dot of the photo to the paper that lands
         nearest to it, so each paper owns one part of the photo. The paper opens into its part: the part starts as a copy
         the size of the paper and grows into place. In the last step it closes back into the paper. */
      const C0 = M.cams[0], ex = Math.max(1, ...M.slots.map(s => Math.abs(s.x - C0.x))), ey = Math.max(1, ...M.slots.map(s => Math.abs(s.y - C0.y)));
      const qx = M.slots.map(s => cx + (s.x - C0.x) * 0.46 * L.FW / ex), qy = M.slots.map(s => cy + (s.y - C0.y) * 0.46 * L.FH / ey);
      const homeX = m => camWide.ox + camWide.s * world[m * 2], homeY = m => camWide.oy + camWide.s * world[m * 2 + 1];
      const nS = M.slots.length, owner = new Int32Array(N).fill(-1), sumX = new Float64Array(nS), sumY = new Float64Array(nS), cnt = new Float64Array(nS), cellR = new Float64Array(nS);
      let classroom = 0;
      if (nS) for (let m = 0; m < N; m++) {
        if (!wide[m] || kind[m * 4]) continue;
        const wx = homeX(m), wy = homeY(m);
        let best = 0, bd = Infinity;
        for (let q = 0; q < nS; q++) { const dd = (qx[q] - wx) ** 2 + (qy[q] - wy) ** 2; if (dd < bd) { bd = dd; best = q; } }
        cast(m, 4, -1, M.slots[best].recent ? 2 : 0, M.slots[best].x, M.slots[best].y); classroom++;
        owner[m] = best; sumX[best] += wx; sumY[best] += wy; cnt[best]++;
      }
      // each part grows about its middle; its reach tells the shader how small the copy starts
      for (let m = 0; m < N; m++) { const q = owner[m]; if (q >= 0) cellR[q] = Math.max(cellR[q], Math.hypot(homeX(m) - sumX[q] / cnt[q], homeY(m) - sumY[q] / cnt[q])); }
      for (let m = 0; m < N; m++) {
        const q = owner[m]; if (q < 0) continue;
        mapPos[m * 4 + 2] = sumX[q] / cnt[q] - cx; mapPos[m * 4 + 3] = sumY[q] / cnt[q] - cy;
        kind[m * 4 + 3] = clamp(Math.round(cellR[q] / 4), 1, 255);
      }

      /* The empty ring of the last step. When the photo closes back into the papers, a few of its dots stay behind on a
         large circle; they turn dark, and the circle shrinks into the ring's place on the map. As many dots as the ring
         has dashes, each going to the place on the ring at its own angle, so no two paths cross. */
      let ringN = 0;
      if (M.next && classroom) {
        const E = M.camEnd, size = 2 * M.next.r * E.z;
        ringN = clamp(Math.floor(Math.PI * size / Math.max(4.6, size * 0.2)), 10, 24);
        const R = 0.36 * L.FH;
        for (let i = 0; i < ringN; i++) {
          const a = 2 * Math.PI * i / ringN - Math.PI / 2, tx = cx + R * Math.cos(a), ty = cy + R * Math.sin(a);
          let best = -1, bd = Infinity;
          for (let m = 0; m < N; m++) {
            if (kind[m * 4] !== 4) continue;
            const dd = (homeX(m) - tx) ** 2 + (homeY(m) - ty) ** 2; if (dd < bd) { bd = dd; best = m; }
          }
          if (best >= 0) { kind[best * 4] = 6; kind[best * 4 + 1] = i; }
        }
      }
      info = { N, portrait: seen.length, nodes: nNodes, edges: NET.edges.length, targets: T.length, orphans, papers: M.slots.length, rings: M.rings.length, classroom, next: !!M.next, ringN };
      return { world, meta, aStill, aPort, netPos, aNet, mapPos, kind, ringN };
    }

    /* ------------------------------------------------------------------
       WebGL: the vertex shader places every dot from the cameras, the window and the scroll position
       ------------------------------------------------------------------ */
    const VS = `
      attribute vec2 aWorld; attribute vec3 aMeta; attribute vec4 aStill; attribute vec4 aPort;
      attribute vec4 aNetPos; attribute vec4 aNet; attribute vec4 aMapPos; attribute vec4 aKind;
      uniform vec2 uRes; uniform vec2 uCtr; uniform vec2 uCamO; uniform float uCamS; uniform vec4 uWin;
      uniform vec2 uWideO; uniform float uWideS; uniform vec4 uWinW;
      uniform float uPitch; uniform float uCover; uniform float uNet;
      uniform float uMap; uniform vec2 uMapCtr; uniform vec3 uMapCam; uniform float uPaper; uniform float uMaxSize; uniform vec2 uClip;
      uniform vec3 uFocus; uniform float uLit; uniform float uNow; uniform float uTeach; uniform float uEnd; uniform float uNextSize;
      uniform vec3 uCam0; uniform vec2 uNext; uniform float uRingN;
      uniform vec3 uSlate; uniform vec3 uPale; uniform vec3 uOrange; uniform vec3 uBlue; uniform vec3 uInk;
      uniform float uTime; uniform float uDpr; uniform float uMotion;
      varying vec3 vCol; varying float vSize; varying float vRing; varying float vDash;
      const float PI = 3.14159265;
      float ease(float t) { return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }
      // at a stop: the papers on that question are blue, the three named ones orange, everything else pale
      vec3 stopCol(float stop, float named, float which) { return abs(stop - which) < 0.5 ? mix(uBlue, uOrange, named) : uPale; }
      // a window: a rounded box that only shows dots inside it, with a ragged edge
      float inWin(vec2 p, vec4 w, float r) {
        vec2 q = abs(p - uCtr) - (w.xy - w.z);
        float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - w.z;
        return smoothstep(0.0, w.w, (r - 0.5) * w.w * 0.9 - sd);
      }
      // where the map's camera puts a place on the map, and whether that is clear of the text
      vec2 onMap(vec2 m) { return uMapCtr + (m - uMapCam.xy) * uMapCam.z; }
      float offText(vec2 p) { return smoothstep(uClip.x - 10.0, uClip.x + 70.0, p.x) * (1.0 - smoothstep(uClip.y, uClip.y + 26.0, p.y)); }
      // when a paper opens into the classroom photo: the middle of the map first, the edges up to a quarter of the move later
      float openDelay(vec2 m) { return 0.25 * clamp(length((m - uCam0.xy) * uCam0.z) / uWinW.x, 0.0, 1.0); }
      void main() {
        vec2 rnd = aMeta.yz;
        float kind = aKind.x, stop = aKind.y;
        float review = mod(aKind.z, 2.0), recent = mod(floor(aKind.z / 2.0), 2.0), named = mod(floor(aKind.z / 4.0), 2.0);

        // the dot's place and colour in the portrait
        vec2 p = uCamO + uCamS * aWorld;
        vec3 col = aPort.rgb;
        float size = mix(aPort.a * 2.0 * uPitch, uPitch * 1.45, uCover) * inWin(p, uWin, rnd.x);

        // the portrait streams into the network: every dot spirals into its circle, the edge of the face first
        float role = aMeta.x, big = aNet.a * 24.0;
        vec2 gather = uCtr + aNetPos.zw, target = uCtr + aNetPos.xy;
        float rad = clamp(length(p - uCtr) / uWin.x, 0.0, 1.0);
        float t1 = clamp((uNet - 0.24 * (1.0 - rad) - 0.06 * rnd.x) / 0.46, 0.0, 1.0), e1 = ease(t1);
        float ang = 2.4 * e1 * uMotion;                                    // how far it turns on the way in
        vec2 rel = (p - gather) * (1.0 - e1);
        p = gather + vec2(rel.x * cos(ang) - rel.y * sin(ang), rel.x * sin(ang) + rel.y * cos(ang));
        col = mix(col, aNet.rgb, smoothstep(0.25, 0.9, e1));
        if (role > 1.5) {
          // a dot of a line: into the circle with the others, then out along the line, nearest the circle first
          float t2 = clamp((uNet - 0.70 - 0.16 * (role - 2.0)) / 0.14, 0.0, 1.0);
          p = mix(p, target, ease(t2));
          size = mix(size * (1.0 - smoothstep(0.7, 1.0, e1)), big, smoothstep(0.0, 0.3, t2));
        } else if (role > 0.5) {
          size = mix(size, big, smoothstep(0.3, 0.85, uNet));            // the dot that plays the circle grows as the others arrive
        } else {
          size *= 1.0 - smoothstep(0.72, 1.0, e1);                         // the others disappear into it
        }

        float ring = 0.0;
        if ((kind > 0.5 && kind < 1.5) || (kind > 2.5 && kind < 3.5)) {
          // a paper (or an empty ring): from its place in the network to its place on the map, seen through the map's camera
          // once the lines are in, every circle sets off for its paper's place; all bend the same way
          float tm = clamp((uMap - 0.3 - 0.15 * rnd.y) / 0.55, 0.0, 1.0), em = ease(tm);
          vec2 mp = onMap(aMapPos.xy), dm = mp - p;
          p = mix(p, mp, em) + vec2(-dm.y, dm.x) * sin(PI * em) * 0.12 * uMotion;
          size = mix(size, uPaper * uMapCam.z, em);
          size *= mix(1.0, offText(p), em);                                 // not under the text
          vec3 mc = mix(uSlate, mix(stopCol(stop, named, uFocus.x), stopCol(stop, named, uFocus.y), uFocus.z), uLit);
          mc = mix(mc, mix(uPale, uOrange, recent), uNow);                  // the papers from last year on
          mc = mix(mc, uPale, smoothstep(0.3, 0.85, uEnd));                 // and all pale in the last step
          col = mix(col, mc, smoothstep(0.6, 1.0, tm));                   // they keep the network's colours until they arrive
          ring = max(review, step(2.5, kind)) * smoothstep(0.55, 1.0, tm);  // papers under review are dotted rings
          float dP = openDelay(aMapPos.xy);
          size *= 1.0 - smoothstep(0.03 + dP, 0.13 + dP, uTeach);          // it hands over to its part of the classroom photo
        } else if (kind > 1.5 && kind < 2.5) {
          // a dot of a line: back into the circle it grew out of, the far end first, where it disappears
          float tl = clamp((uMap - 0.18 * (1.0 - (role - 2.0))) / 0.2, 0.0, 1.0);
          p = mix(p, uCtr + aMapPos.xy, ease(tl));
          size *= 1.0 - smoothstep(0.45, 1.0, tl);
        } else if (kind > 3.5 && (uTeach > 0.0 || uEnd > 0.0)) {
          /* a dot of the classroom photo. Its paper opens into its part of the photo: the part starts as a copy the size
             of the paper, turned a little, and grows into place, all its dots together. uTeach runs back down in the last
             step, so the part closes into the paper the same way. */
          bool stays = kind > 5.5 && uEnd > 0.0;                            // a dot that draws the last ring stays out
          float bx = stays ? 1.0 : uTeach, dP = openDelay(aMapPos.xy);
          vec2 src = onMap(aMapPos.xy), cen = uCtr + aMapPos.zw, home = uWideO + uWideS * aWorld;
          float reach = aKind.w * 4.0, dd = clamp(length(home - cen) / reach, 0.0, 1.0);
          float tb = clamp((bx - 0.05 - dP - 0.06 * dd) / 0.6, 0.0, 1.0), eb = ease(tb);
          float ang = -0.9 * (1.0 - eb) * uMotion;
          vec2 rel = (home - cen) * mix(min(1.0, 0.5 * uPaper * uMapCam.z / reach), 1.0, eb);
          p = mix(src, cen, eb) + vec2(rel.x * cos(ang) - rel.y * sin(ang), rel.x * sin(ang) + rel.y * cos(ang));
          vec3 pc = mix(mix(uPale, uOrange, recent), uPale, smoothstep(0.3, 0.85, uEnd));
          col = mix(pc, aStill.rgb, smoothstep(0.2, 0.8, eb));
          size = aStill.a * 2.0 * uPitch * inWin(home, uWinW, rnd.x) * smoothstep(0.0, 0.1, tb) * mix(0.6, 1.0, eb);
          if (stays) {
            // the photo closes around it; it turns dark, and with the others on its circle it shrinks into the empty ring
            float R = 0.5 * uNextSize * uMapCam.z * (1.0 + 0.05 * sin(uTime * 2.2) * uMotion);
            float rd = clamp(0.55 * PI * 2.0 * R / uRingN, 2.4, 5.5);
            float a = 2.0 * PI * aKind.y / uRingN - 0.5 * PI;
            float tr = clamp((uEnd - 0.55 - 0.03 * aKind.y / uRingN) / 0.37, 0.0, 1.0), er = ease(tr);   // all nearly together, so the circle stays round
            vec2 dest = onMap(uNext) + R * vec2(cos(a), sin(a));
            p = mix(home, dest, er);
            float dark = smoothstep(0.3, 0.55, uEnd);
            col = mix(aStill.rgb, uInk, dark);
            size = mix(size, mix(rd * 1.6, rd, er), dark) * mix(1.0, offText(p), er);
          }
        }

        p += vec2(sin(uTime * 0.9 + rnd.x * 61.0), cos(uTime * 0.8 + rnd.y * 47.0)) * 0.3 * uMotion;
        size = min(size, uMaxSize);
        vSize = size * uDpr; vCol = col; vRing = ring;
        vDash = max(6.0, floor(PI * size / max(4.6, size * 0.2)));         // dashes round a ring: a whole number, so there is no seam
        gl_PointSize = vSize + 1.0;
        vec2 c = p / uRes * 2.0 - 1.0;
        gl_Position = size < 0.03 ? vec4(2.0, 2.0, 0.0, 1.0) : vec4(c.x, -c.y, 0.0, 1.0);
      }`;
    const FS = `
      precision mediump float;
      varying vec3 vCol; varying float vSize; varying float vRing; varying float vDash;
      void main() {
        vec2 pc = gl_PointCoord - 0.5;
        float dist = length(pc) * (vSize + 1.0);
        float a = clamp(vSize * 0.5 - dist + 0.5, 0.0, 1.0);
        if (vRing > 0.001) {
          float w = clamp(vSize * 0.14, 2.0, 6.0);
          float band = a * clamp(dist - (vSize * 0.5 - w) + 0.5, 0.0, 1.0);
          float ph = fract(atan(pc.y, pc.x) / 6.2831853 * vDash);
          a = mix(a, band * smoothstep(0.0, 0.12, ph) * (1.0 - smoothstep(0.5, 0.62, ph)), vRing);
        }
        a *= min(1.0, vSize);
        if (a <= 0.0) discard;
        gl_FragColor = vec4(vCol * a, a);
      }`;
    function compile(type, src) { const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); return sh; }
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const uni = {};
    ['uRes', 'uCtr', 'uCamO', 'uCamS', 'uWin', 'uWideO', 'uWideS', 'uWinW', 'uPitch', 'uCover', 'uNet', 'uTime', 'uDpr', 'uMotion',
     'uMap', 'uMapCtr', 'uMapCam', 'uPaper', 'uMaxSize', 'uClip', 'uFocus', 'uLit', 'uNow', 'uTeach', 'uEnd', 'uNextSize', 'uCam0', 'uNext', 'uRingN',
     'uInk', 'uSlate', 'uPale', 'uOrange', 'uBlue'].forEach(n => { uni[n] = gl.getUniformLocation(prog, n); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);

    let buffers = [];
    function attribute(name, data, size, asFraction = true) {    // bytes arrive as 0..1 unless asFraction is false
      const loc = gl.getAttribLocation(prog, name), buf = gl.createBuffer(), bytes = data instanceof Uint8Array;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, bytes ? gl.UNSIGNED_BYTE : gl.FLOAT, bytes && asFraction, 0, 0);
      buffers.push(buf);
    }
    function build() {
      layout();
      builtW = W; builtH = H; $('stage').style.height = H + 'px';
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const t0 = performance.now(), dts = buildDots(); info.buildMs = Math.round(performance.now() - t0);
      buffers.forEach(b => gl.deleteBuffer(b)); buffers = [];
      attribute('aWorld', dts.world, 2); attribute('aMeta', dts.meta, 3); attribute('aStill', dts.aStill, 4);
      attribute('aPort', dts.aPort, 4); attribute('aNetPos', dts.netPos, 4); attribute('aNet', dts.aNet, 4);
      attribute('aMapPos', dts.mapPos, 4); attribute('aKind', dts.kind, 4, false);
      gl.uniform2f(uni.uRes, W, H); gl.uniform2f(uni.uCtr, L.cx, L.cy); gl.uniform1f(uni.uPitch, L.pitch);
      gl.uniform2f(uni.uCamO, camFace.ox, camFace.oy); gl.uniform1f(uni.uCamS, camFace.s); gl.uniform4f(uni.uWin, winFace.hx, winFace.hy, winFace.r, winFace.f);
      gl.uniform2f(uni.uWideO, camWide.ox, camWide.oy); gl.uniform1f(uni.uWideS, camWide.s); gl.uniform4f(uni.uWinW, winWide.hx, winWide.hy, winWide.r, winWide.f);
      gl.uniform1f(uni.uNextSize, M.next ? 2 * M.next.r : 0); gl.uniform1f(uni.uRingN, Math.max(1, dts.ringN));
      if (M.next) gl.uniform2f(uni.uNext, M.next.x, M.next.y);
      gl.uniform3f(uni.uCam0, M.cams[0].x, M.cams[0].y, M.cams[0].z);
      gl.uniform1f(uni.uDpr, dpr); gl.uniform1f(uni.uMotion, reduceMotion ? 0 : 1);
      gl.uniform2f(uni.uMapCtr, M.box.cx, M.box.cy); gl.uniform1f(uni.uPaper, PAPER); gl.uniform1f(uni.uMaxSize, maxPoint / dpr - 2);
      gl.uniform3fv(uni.uSlate, SLATE); gl.uniform3fv(uni.uPale, PALE); gl.uniform3fv(uni.uOrange, ORANGE); gl.uniform3fv(uni.uBlue, BLUE); gl.uniform3fv(uni.uInk, INK);
      buildLabels();
    }

    /* ------------------------------------------------------------------
       The names under the groups, and the title of the paper being pointed at. These are ordinary page
       elements placed from the map's camera, so they stay sharp and can be read by a screen reader.
       ------------------------------------------------------------------ */
    const labelsEl = $('labels'), tip = $('tip'), halo = $('halo');
    let labelEls = [], nextEl = null;
    function buildLabels() {
      labelsEl.textContent = '';
      labelEls = GROUPS.map(g => {
        const d = el('div', 'glabel'), lp = labelParts(g, M.tall);
        lp.main.forEach((t, i) => { if (i) d.append(document.createElement('br')); d.append(t); });
        if (lp.sub) d.append(el('small', '', lp.sub));
        labelsEl.append(d); return d;
      });
      nextEl = el('div', 'glabel next', NEXT_LABEL); labelsEl.append(nextEl);
    }
    const showAt = (d, x, y, op) => {
      if (op < 0.004) { d.style.visibility = 'hidden'; return; }
      d.style.visibility = 'visible'; d.style.opacity = op.toFixed(3);
      d.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, 0)`;
    };
    function placeLabels(sc) {
      const base = smooth(0.8, 1, sc.map) * (sc.end > 0 ? smooth(0.72, 0.92, sc.end) : 1 - smooth(0, 0.3, sc.teach));
      const fit = (x, y) => smooth(M.clipX, M.clipX + 70, x - 30) * (1 - smooth(sc.mcam.y1 - 30, sc.mcam.y1, y)) * smooth(34, 58, y);   // not under the text or the header
      if (nextEl) {
        const x = M.box.cx + (M.next.x - sc.mcam.x) * sc.mcam.z, y = M.box.cy + (M.next.y + M.next.r - sc.mcam.y) * sc.mcam.z + 7;
        showAt(nextEl, x, y, smooth(0.86, 1, sc.end) * fit(x, y));
      }
      GROUPS.forEach((g, i) => {
        const d = labelEls[i]; if (!d) return;
        // at a stop the text beside the map names the question, so its own label goes and the others step back
        const at = s => g.stop === s ? (STOPS[s].groups.length > 1 ? 1 : 0) : 0.45;
        const x = M.box.cx + (g.c[0] - sc.mcam.x) * sc.mcam.z, y = M.box.cy + (g.c[1] + g.r - sc.mcam.y) * sc.mcam.z + 7;
        showAt(d, x, y, base * lerp(1, lerp(at(sc.focus[0]), at(sc.focus[1]), sc.focus[2]), sc.lit * (1 - sc.now)) * lerp(1, 0.75, sc.end) * fit(x, y));
      });
    }
    /* Where paper i is on screen, and its radius: the same arithmetic as the shader. */
    function paperAt(i, sc) {
      const s = M.slots[i], z = sc.mcam.z;
      return [M.box.cx + (s.x - sc.mcam.x) * z, M.box.cy + (s.y - sc.mcam.y) * z, Math.min(PAPER * z, maxPoint / dpr - 2) / 2];
    }
    let pointer = null, pinned = false, hot = -1, stale = false, cur = null;
    function updateHover(sc) {
      if (hoverForced !== null && M.slots[+hoverForced]) pointer = paperAt(+hoverForced, sc).slice(0, 2);
      let hit = -1;
      if (pointer && sc.map > 0.985 && sc.teach < 0.01) {
        let bd = Infinity;
        for (let i = 0; i < M.slots.length; i++) {
          const [x, y, r] = paperAt(i, sc), dd = Math.hypot(pointer[0] - x, pointer[1] - y);
          if (dd < r + 4 && dd < bd && x > M.clipX + 40 && y < sc.mcam.y1) { bd = dd; hit = i; }
        }
      }
      if (hit !== hot || stale) {
        hot = hit; stale = false;
        document.documentElement.style.cursor = hot >= 0 && !pinned ? 'pointer' : '';
        if (hot >= 0) {
          const p = M.slots[hot].p;
          tip.firstChild.textContent = p.title;
          const when = underReview(p) || (p.venue || '').includes(p.year) ? '' : p.year;      // many venues already carry the year
          tip.lastChild.textContent = [p.venue, when].filter(Boolean).join(' · ') + (pinned ? ' · open ↗' : '');
          tip.href = hrefOf(p);
        }
        tip.classList.toggle('on', hot >= 0); tip.classList.toggle('pinned', hot >= 0 && pinned);
        halo.style.opacity = hot >= 0 ? 1 : 0;
      }
      if (hot < 0) return;
      const [x, y, r] = paperAt(hot, sc), w = tip.offsetWidth, h = tip.offsetHeight;
      const top = y - r - h - 10 < 8 ? y + r + 10 : y - r - h - 10;
      tip.style.transform = `translate(${clamp(x - w / 2, 8, W - w - 8).toFixed(1)}px, ${top.toFixed(1)}px)`;
      Object.assign(halo.style, { width: (2 * r + 8) + 'px', height: (2 * r + 8) + 'px', transform: `translate(${(x - r - 4).toFixed(1)}px, ${(y - r - 4).toFixed(1)}px)` });
    }
    const within = (e, sel) => e.target instanceof Element && e.target.closest(sel);
    addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; if (pinned) { pinned = false; stale = true; } pointer = within(e, '.copy') ? null : [e.clientX, e.clientY]; });
    addEventListener('pointerdown', e => {            // on a touch screen a tap shows the title, and tapping the title opens the paper
      if (e.pointerType !== 'touch' || within(e, '#tip')) return;
      pinned = true; stale = true; pointer = within(e, '.copy') ? null : [e.clientX, e.clientY];
    });
    document.documentElement.addEventListener('pointerleave', () => { if (!pinned) pointer = null; });
    addEventListener('click', e => {                  // with a mouse, clicking a circle opens its paper
      if (hot < 0 || pinned || within(e, 'a, .copy')) return;
      const href = hrefOf(M.slots[hot].p); if (href) window.open(href, '_blank', 'noopener');
    });

    /* ------------------------------------------------------------------
       Scroll position (in screen heights) drives everything
       ------------------------------------------------------------------ */
    function buildTimeline() {
      steps = [...main.querySelectorAll('.step')];
      HEIGHTS = steps.map(s => +s.dataset.h);
      const unit = window.CSS && CSS.supports('height', '1svh') ? 'svh' : 'vh';
      steps.forEach((s, i) => { s.style.height = HEIGHTS[i] * 100 + unit; });
      TOPS = []; let acc = 0; HEIGHTS.forEach(h => { TOPS.push(acc); acc += h; });
      MV = TOPS.map(t => [t - 0.95, t - 0.08]);      // a section's move runs while its text scrolls into place
      SEC = { res: steps.indexOf($('secRes')), map: steps.indexOf($('secMap')), now: steps.indexOf($('secNow')), teach: steps.indexOf($('secTeach')), end: steps.indexOf($('secEnd')) };
      // the big regroupings get more room: the face into the network starts as soon as the photo has gone
      MV[SEC.res] = [TOPS[SEC.res] - 1.22, TOPS[SEC.res] - 0.05];
      MV[SEC.map] = [TOPS[SEC.map] - 1.3, TOPS[SEC.map] - 0.08];
      MV[SEC.teach] = [TOPS[SEC.teach] - 1.25, TOPS[SEC.teach] - 0.05];      // and so do the papers opening into the photo
      MV[SEC.end] = [TOPS[SEC.end] - 1.25, TOPS[SEC.end] - 0.05];            // and closing again
      if (forced !== null) {                        // static mode: show the section the frozen position falls in
        document.body.classList.add('static');
        const p = parseFloat(forced); let idx = 0; for (let i = 0; i < TOPS.length; i++) if (p >= TOPS[i] - 0.45) idx = i;
        steps[idx].classList.add('on');
      }
    }

    const target = () => forced !== null ? parseFloat(forced) : scrollY / vh;
    let shown = 0, last = performance.now(), ready = false;
    const topCopy = document.querySelector('#top .copy'); let topFade = 1;
    function frame(now) {
      requestAnimationFrame(frame);
      if (!ready) return;
      const dt = Math.min(0.25, (now - last) / 1000); last = now;
      shown += (target() - shown) * (reduceMotion || forced !== null ? 1 : 1 - Math.exp(-dt * 10));
      const sc = cur = sceneAt(shown);
      gl.uniform1f(uni.uCover, sc.cover); gl.uniform1f(uni.uNet, sc.net);
      gl.uniform1f(uni.uMap, sc.map); gl.uniform3f(uni.uMapCam, sc.mcam.x, sc.mcam.y, sc.mcam.z); gl.uniform2f(uni.uClip, M.clipX, sc.mcam.y1);
      gl.uniform3f(uni.uFocus, sc.focus[0], sc.focus[1], sc.focus[2]);
      gl.uniform1f(uni.uLit, sc.lit); gl.uniform1f(uni.uNow, sc.now); gl.uniform1f(uni.uTeach, sc.teach); gl.uniform1f(uni.uEnd, sc.end);
      gl.uniform1f(uni.uTime, now / 1000);
      gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, N);
      // the real photo covers its dots at the top of the page
      const po = 1 - smooth(TL.cover[0], TL.cover[1] - 0.02, shown);
      photo.style.opacity = po; photo.style.visibility = po > 0.002 ? 'visible' : 'hidden';
      // on a narrow screen the name sits where the network forms, so it fades as the face starts to move
      const no = L.wide ? 1 : 1 - smooth(MV[SEC.res][0], MV[SEC.res][0] + 0.3, shown);
      if (no !== topFade) { topFade = no; topCopy.style.opacity = no; }
      placeLabels(sc); updateHover(sc); placeCue(now);
    }

    // The cue at the bottom: it shows a moment after the page opens and stays until the last section.
    // ?cue=1 shows it in static mode ("Scroll"), ?cue=2 as it looks after the first scroll ("Keep scrolling"), for screenshots.
    const cue = $('cue'), cueText = $('cueText'), cueForced = query.get('cue'), cueFrom = performance.now() + 700;
    let scrolled = cueForced === '2';
    cue.addEventListener('click', () => {
      const next = TOPS.find(t => t > target() + 0.05);
      if (next !== undefined) scrollTo({ top: next * vh, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    function placeCue(now) {
      if (!scrolled && forced === null && scrollY > 4) scrolled = true;
      const on = cueForced !== null || (forced === null && now > cueFrom && shown < TOPS[SEC.end] - 0.6);
      if (on !== cue.classList.contains('on')) cue.classList.toggle('on', on);
      const t = scrolled ? 'Keep scrolling' : 'Scroll';
      if (cueText.textContent !== t) cueText.textContent = t;
    }

    let pending = false, builtW = 0, builtH = 0;
    addEventListener('resize', () => {
      if (pending || !ready) return;
      // on a phone the address bar sliding away changes the height a little: not worth rebuilding every dot for
      if (innerWidth === builtW && Math.abs(innerHeight - builtH) < builtH * 0.2 && matchMedia('(pointer: coarse)').matches) return;
      pending = true; requestAnimationFrame(() => { pending = false; build(); });
    });

    async function start() {
      still = await load(STILL.src);
      if (!still) throw new Error('could not load ' + STILL.src);
      // the heights of the text cards decide where the map goes, so wait for the fonts (but not for long)
      if (document.fonts && document.fonts.ready) fontsIn = await Promise.race([document.fonts.ready.then(() => true), new Promise(ok => setTimeout(() => ok(false), 1500))]);
      buildTimeline();
      build(); shown = target(); ready = true;
      window.__dots = {
        info: () => info, shown: () => shown, layout: () => L, scene: () => sceneAt(shown), tops: () => TOPS, moves: () => MV,
        cams: () => ({ camFace, camWide, camScreen }), map: () => M, groups: () => GROUPS.map(g => ({ id: g.id, n: g.papers.length, since: g.since, stop: g.stop })),
        paperAt: i => paperAt(i, cur), point: (x, y) => { pointer = x == null ? null : [x, y]; }, hot: () => hot,
      };
    }
    let fontsIn = true;
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (ready && !fontsIn) build(); });   // the fonts came late: card heights change
    const go = () => start().catch(err => console.error('dots page failed to start', err));
    if (photo.complete && photo.naturalWidth) go(); else photo.addEventListener('load', go, { once: true });
    requestAnimationFrame(frame);
  })();
})();

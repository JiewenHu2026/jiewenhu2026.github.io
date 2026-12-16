import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const docs = join(root, 'docs');
const siteUrl = 'https://jiewenhu2026.github.io/';
const languages = ['en', 'zh-Hans'];

function t(language, english, chinese) {
  return language === 'zh-Hans' ? chinese : english;
}

function siteName(language) {
  return t(language, 'Jiewen Hu', '胡婕雯');
}

function languagePath(language) {
  return t(language, '', 'zh/');
}

function assetPrefix(prefix, language) {
  return prefix.startsWith('/') ? '/' : prefix + t(language, '', '../');
}

async function readContent(name) {
  const text = await readFile(join(root, 'content', name), 'utf8');
  return JSON.parse(text.replace(/^\uFEFF/, ''));
}

function readOptionalContent(name) {
  return readContent(name).catch((error) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
}

const [projects, pressRecords, honors, projectTranslations, pressTranslations, honorTranslations, noteRecords, noteTranslations] = await Promise.all([
  readContent('projects.json'),
  readOptionalContent('press.json'),
  readOptionalContent('honors.json'),
  readContent('projects.zh.json'),
  readContent('press.zh.json'),
  readContent('honors.zh.json'),
  readOptionalContent('notes.json'),
  readOptionalContent('notes.zh.json'),
]);

async function readVersionSource(path) {
  const text = await readFile(path, 'utf8');
  return text.replace(/\r\n/g, '\n');
}

function assetVersion(source) {
  return createHash('sha256').update(source).digest('hex').slice(0, 12);
}

const [siteStyles, portfolioStyles, daylightStyles, clockScript, archiveFreshnessScript, aboutStyles, aboutRevealScript, pressScript] = await Promise.all([
  readVersionSource(join(docs, 'assets', 'site.css')),
  readVersionSource(join(docs, 'assets', 'portfolio.css')),
  readVersionSource(join(docs, 'assets', 'daylight.css')),
  readVersionSource(join(docs, 'assets', 'philadelphia-clock.js')),
  readVersionSource(join(docs, 'assets', 'archive-freshness.js')),
  readVersionSource(join(docs, 'assets', 'about.css')),
  readVersionSource(join(docs, 'assets', 'about-reveal.js')),
  readVersionSource(join(docs, 'assets', 'press.js')),
]);
const notesStylesVersion = assetVersion(await readVersionSource(join(docs, 'assets', 'notes.css')));
const siteStylesVersion = assetVersion(siteStyles);
const portfolioStylesVersion = assetVersion(portfolioStyles);
const daylightStylesVersion = assetVersion(daylightStyles);
const clockScriptVersion = assetVersion(clockScript);
const archiveFreshnessVersion = assetVersion(archiveFreshnessScript);
const aboutStylesVersion = assetVersion(aboutStyles);
const aboutRevealVersion = assetVersion(aboutRevealScript);
const pressScriptVersion = assetVersion(pressScript);
const editorialStylesVersion = assetVersion(await readVersionSource(join(docs, 'assets', 'editorial.css')));
const projectGalleryStylesVersion = assetVersion(await readVersionSource(join(docs, 'assets', 'project-gallery.css')));
const galleryScriptVersion = assetVersion(await readVersionSource(join(docs, 'assets', 'gallery.js')));
const comicStylesVersion = assetVersion(await readVersionSource(join(docs, 'assets', 'comic-reader.css')));
const comicScriptVersion = assetVersion(await readVersionSource(join(docs, 'assets', 'comic-reader.js')));
const imageCursorScriptVersion = assetVersion(await readVersionSource(join(docs, 'assets', 'image-cursor.js')));
const homeIndexScriptVersion = assetVersion(await readVersionSource(join(docs, 'assets', 'home-index.js')));
const projectsPreviewScriptVersion = assetVersion(await readVersionSource(join(docs, 'assets', 'projects-preview.js')));
const languageSwitchVersion = assetVersion(await readVersionSource(join(docs, 'assets', 'language-switch.js')));
const cvPath = 'files/jiewen-hu-cv.pdf';
const cvVersion = assetVersion(await readFile(join(docs, cvPath)));

const sharedArchiveSources = await Promise.all([
  readVersionSource(fileURLToPath(import.meta.url)),
  siteStyles,
  portfolioStyles,
  daylightStyles,
  clockScript,
  archiveFreshnessScript,
  readVersionSource(join(docs, 'assets', 'reference-type.css')),
  pressScript,
  imageCursorScriptVersion,
  languageSwitchVersion,
]);

function archiveVersion(data) {
  const hash = createHash('sha256').update(JSON.stringify(data));
  for (const source of sharedArchiveSources) hash.update(source);
  return hash.digest('hex').slice(0, 16);
}

const archiveVersions = {
  press: archiveVersion([pressRecords, pressTranslations]),
  awards: archiveVersion([
    projects.map(({ slug, title, year, awards }) => ({ slug, title, year, awards })),
    honors,
    projectTranslations,
    honorTranslations,
    aboutStylesVersion,
    aboutRevealVersion,
    cvVersion,
  ]),
};

const entities = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escape(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => entities[character]);
}

function localPath(value) {
  if (typeof value !== 'string' || !value || value.includes('\\')) {
    throw new Error('Invalid media path: ' + value);
  }
  return value.split('/').map((segment) => {
    if (!segment || segment === '.' || segment === '..') {
      throw new Error('Invalid media path: ' + value);
    }
    return encodeURIComponent(segment);
  }).join('/');
}

function safeUrl(value) {
  if (!value) return null;
  const url = new URL(value);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('Unsupported link protocol: ' + url.protocol);
  }
  return escape(url.href);
}

function paragraphs(items = []) {
  return items.map((item) => '<p>' + escape(item) + '</p>').join('\n');
}

function cvLink(prefix, language) {
  return '<a href="' + assetPrefix(prefix, language) + cvPath + '?v=' + cvVersion +
    '" target="_blank" rel="noopener">' + t(language, 'View CV', '查看英文简历') + ' <span aria-hidden="true">↗</span></a>';
}

function siteHeader(prefix, route, language, alternateRoute) {
  const home = assetPrefix(prefix, language);
  const navigation = [
    [home, t(language, 'Home', '首页'), ''],
    [prefix + 'projects/', t(language, 'Projects', '项目'), 'projects/'],
    ...(press.length ? [[prefix + 'press/', t(language, 'Press', '报道'), 'press/']] : []),
    [prefix + 'notes/', t(language, 'Notes', '随笔'), 'notes/'],
    [prefix + 'about/', t(language, 'About', '关于'), 'about/'],
    [prefix + 'contact/', t(language, 'Contact', '联系'), 'contact/'],
  ];
  const alternate = t(language, 'zh-Hans', 'en');
  const switchLabel = t(language, '中', 'EN');
  return [
    '<header class="site-header">',
    '  <a class="wordmark" href="' + home + '" aria-label="' + t(language, 'Jiewen Hu home', '胡婕雯首页') + '">Jiewen Hu</a>',
    '  <nav class="site-navigation" aria-label="' + t(language, 'Main navigation', '主导航') + '">',
    ...navigation.map(([href, label, path]) => {
      let current = route === path ? ' aria-current="page"' : '';
      const activeProject = path === 'projects/' && route?.startsWith('work/');
      const activeNote = path === 'notes/' && route?.startsWith(path) && route !== path;
      if (activeProject || activeNote) current = ' aria-current="location"';
      return '    <a href="' + href + '"' + current + '>' + label + '</a>';
    }),
    ...(route ? [
      '    <a class="language-switch" href="' + home + languagePath(alternate) + alternateRoute +
        '" lang="' + alternate + '" hreflang="' + alternate +
        '" aria-label="' + t(language, '中文', 'English') + '">' + switchLabel + '</a>',
    ] : []),
    '  </nav>',
    '</header>',
  ].join('\n');
}

function philadelphiaClock(language, indent = '') {
  return [
    '<aside class="philadelphia-clock" id="philadelphia-clock" aria-label="' + t(language, 'Local time in Philadelphia', '费城当地时间') + '" hidden>',
    '  <p>' + t(language, 'Philadelphia', '费城') + ' · <time id="philadelphia-clock-time"></time></p>',
    '  <p>' + t(language, 'The site follows the city’s daylight.', '网站配色随费城的昼夜变化。') + '</p>',
    '</aside>',
  ].map((line) => indent + line).join('\n');
}

// Match the same artwork in both languages, including previews and book pages
// whose img elements are created after the HTML has loaded.
const darkArtwork = [
  'media/leaving-traces/',
  'media/back-to-roots/comic-',
  'media/whispers-beyond-the-looking-glass/web/hand-drawn-render.webp',
  ...[1, 2, 4, 5, 6, 8, 9].map(n => `media/notes/designing-beyond-daylight-and-permanence/figure-${n}.jpg`),
];

// In 8-bit sRGB the wax backdrops are #040001 and #100000. Fade a black
// matte out between R + 3G + 3B = 26 and 40, leaving brighter colors intact.
const blackBackdrop = `<svg width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;pointer-events:none">
  <defs>
    <filter id="black-backdrop" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feColorMatrix in="SourceGraphic" type="matrix" result="matte"
        values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -19.125 -57.375 -57.375 0 3"/>
      <feComposite in="matte" in2="SourceGraphic" operator="atop"/>
    </filter>
  </defs>
</svg>`;

function layout({ body, title, description, prefix, route, language, socialImage, alternateRoute = route, hasBook = false, notFound = false }) {
  const assets = assetPrefix(prefix, language);
  const home = route === '';
  const about = route === 'about/';
  const project = route?.startsWith('work/');
  const projectIndex = route === 'projects/';
  const notesSection = route?.startsWith('notes/');
  const noteArticle = notesSection && route !== 'notes/';
  const editorial = home || project || projectIndex || route === 'contact/';
  const archive = route === 'press/' ? 'press' : about ? 'awards' : '';
  const archiveAttributes = archive ? ' data-archive="' + archive + '" data-archive-version="' + archiveVersions[archive] + '"' : '';
  const tags = [
    '<!doctype html>',
    '<html lang="' + language + '">',
    '<head>',
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    '  <title>' + escape(title) + '</title>',
    '  <meta name="description" content="' + escape(description) + '">',
    '  <meta name="theme-color" content="#000000">',
    '  <script src="' + assets + 'assets/philadelphia-clock.js?v=' + clockScriptVersion + '"></script>',
    '  <link rel="icon" type="image/svg+xml" href="' + assets + 'assets/mark.svg">',
  ];
  if (notFound) {
    tags.push('  <meta name="robots" content="noindex">');
  } else {
    const canonical = new URL(languagePath(language) + route, siteUrl).href;
    tags.push(
      '  <link rel="canonical" href="' + escape(canonical) + '">',
      ...(!home && alternateRoute === route ? [
        ...languages.map((alternate) => '  <link rel="alternate" hreflang="' + alternate + '" href="' +
          escape(new URL(languagePath(alternate) + route, siteUrl).href) + '">'),
        '  <link rel="alternate" hreflang="x-default" href="' + escape(new URL(route, siteUrl).href) + '">',
      ] : []),
      '  <meta property="og:locale" content="' + t(language, 'en_US', 'zh_CN') + '">',
      '  <meta property="og:title" content="' + escape(title) + '">',
      '  <meta property="og:description" content="' + escape(description) + '">',
      '  <meta property="og:type" content="' + (noteArticle ? 'article' : 'website') + '">',
      '  <meta property="og:url" content="' + escape(canonical) + '">',
    );
    if (socialImage) {
      tags.push('  <meta property="og:image" content="' + escape(socialImage.url) + '">');
      if (socialImage.alt) tags.push('  <meta property="og:image:alt" content="' + escape(socialImage.alt) + '">');
    }
  }
  tags.push('  <link rel="stylesheet" href="' + assets + 'assets/site.css?v=' + siteStylesVersion + '">');
  tags.push('  <link rel="stylesheet" href="' + assets + 'assets/portfolio.css?v=' + portfolioStylesVersion + '">');
  tags.push('  <link rel="stylesheet" href="' + assets + 'assets/reference-type.css">');
  tags.push('  <link rel="stylesheet" href="' + assets + 'assets/daylight.css?v=' + daylightStylesVersion + '">');
  tags.push('  <script defer src="' + assets + 'assets/archive-freshness.js?v=' + archiveFreshnessVersion + '"></script>');
  tags.push('  <script defer src="' + assets + 'assets/image-cursor.js?v=' + imageCursorScriptVersion + '"></script>');
  if (route) tags.push('  <script defer src="' + assets + 'assets/language-switch.js?v=' + languageSwitchVersion + '"></script>');
  if (home) tags.push('  <script defer src="' + assets + 'assets/home-index.js?v=' + homeIndexScriptVersion + '"></script>');
  if (projectIndex) tags.push('  <script defer src="' + assets + 'assets/projects-preview.js?v=' + projectsPreviewScriptVersion + '"></script>');
  if (about) tags.push(
    '  <link rel="stylesheet" href="' + assets + 'assets/about.css?v=' + aboutStylesVersion + '">',
    '  <script defer src="' + assets + 'assets/about-reveal.js?v=' + aboutRevealVersion + '"></script>',
  );
  if (route === 'press/') tags.push('  <script defer src="' + assets + 'assets/press.js?v=' + pressScriptVersion + '"></script>');
  if (notesSection) tags.push('  <link rel="stylesheet" href="' + assets + 'assets/notes.css?v=' + notesStylesVersion + '">');
  if (editorial) tags.push('  <link rel="stylesheet" href="' + assets + 'assets/editorial.css?v=' + editorialStylesVersion + '">');
  if (project) tags.push(
    '  <link rel="stylesheet" href="' + assets + 'assets/project-gallery.css?v=' + projectGalleryStylesVersion + '">',
    '  <script defer src="' + assets + 'assets/gallery.js?v=' + galleryScriptVersion + '"></script>',
  );
  if (hasBook) tags.push(
    '  <link rel="stylesheet" href="' + assets + 'assets/comic-reader.css?v=' + comicStylesVersion + '">',
    '  <script defer src="' + assets + 'assets/vendor/page-flip-2.0.7.browser.js"></script>',
    '  <script defer src="' + assets + 'assets/comic-reader.js?v=' + comicScriptVersion + '"></script>',
  );
  const backdrops = darkArtwork.filter(path => body.includes(path));
  if (backdrops.length) {
    tags.push('  <style>', '    ' + backdrops.map(path => `img[src*="${path}"]`).join(',\n    ') +
      ' { filter: url(#black-backdrop) }', '  </style>');
  }
  tags.push(
    '</head>',
    '<body' + (project ? ' class="project-body"' : '') + archiveAttributes + '>',
    ...(backdrops.length ? [blackBackdrop] : []),
    '<a class="skip-link" href="#main-content">' + t(language, 'Skip to content', '跳转到正文') + '</a>',
    siteHeader(prefix, route, language, alternateRoute),
    body,
  );
  if (home || projectIndex) tags.push(philadelphiaClock(language));
  tags.push('</body>', '</html>', '');
  return tags.join('\n');
}

const introduction = 'Landscape design and research on how places hold memory and change over time.';
const biography = 'Jiewen Hu is a landscape designer based in Philadelphia. Her work explores how landscapes hold memory and how ecological repair can support communities.';
const featuredSlugs = ['leaving-traces', 'back-to-roots', 'from-ruins-to-roots', 'ground-in-friction'];
const lastProjectSlugs = ['the-latent-ground', 'for-whoever-comes-next', 'not-quite-order', 'whispers-beyond-the-looking-glass'];

function projectMedia(project, file) {
  return 'media/' + localPath(project.slug) + '/' + localPath(file);
}

function projectCover(project) {
  const slide = project.slides[0];
  return { src: projectMedia(project, project.cover || slide.file), alt: project.coverAlt || slide.alt };
}

function orderedProjects(projects) {
  const featured = featuredSlugs.map((slug) => projects.find((project) => project.slug === slug)).filter(Boolean);
  const last = lastProjectSlugs.map((slug) => projects.find((project) => project.slug === slug)).filter(Boolean);
  const entries = [...projects].sort((a, b) => Number(b.year) - Number(a.year));
  return [
    ...featured,
    ...entries.filter(({ slug }) => !featuredSlugs.includes(slug) && !lastProjectSlugs.includes(slug)),
    ...last,
  ];
}

function projectListingTitle(project, language) {
  const title = escape(project.title);
  if (language !== 'en' || !project.showChineseTitleInListings) return title;
  const chineseTitle = projectTranslations[project.slug]?.title;
  return chineseTitle ? title + '&nbsp;<span lang="zh-Hans">' + escape(chineseTitle) + '</span>' : title;
}

const homeTitle = 'Jiewen Hu | Landscape Architecture';

function homePage() {
  const index = orderedProjects(projects).map((project) => {
    return '      <a href="./work/' + localPath(project.slug) + '/" data-project="' + project.slug +
      '" data-preview="./' + projectCover(project).src + '">' + projectListingTitle(project, 'en') + '</a>';
  }).join('\n      <span aria-hidden="true">·</span>\n');
  const body = [
    '<main id="main-content" class="portfolio-home">',
    '  <h1 class="sr-only">' + homeTitle + '</h1>',
    ...(index ? [
      '  <section class="home-reel" id="work" aria-label="Selected projects">',
      '    <nav class="home-work-index" aria-label="Projects by title">',
      index,
      '    </nav>',
      '  </section>',
    ] : []),
    '  <section class="portfolio-shell home-bio" id="about" aria-labelledby="home-about-title">',
    '    <div class="home-bio-inner">',
    '      <h2 id="home-about-title" class="section-label">About</h2>',
    '      <p>' + biography + '</p>',
    '      <p>She practices at OLIN and holds a Master of Landscape Architecture from the University of Pennsylvania.</p>',
    '      <p class="home-bio-links">',
    '        ' + cvLink('./', 'en'),
    '        <a href="./about/">About Jiewen <span aria-hidden="true">↗</span></a>',
    '        <a href="./projects/">View projects <span aria-hidden="true">↗</span></a>',
    '      </p>',
    '    </div>',
    '  </section>',
    '</main>',
  ].filter(Boolean).join('\n');
  return layout({
    title: homeTitle,
    description: introduction,
    language: 'en',
    prefix: './',
    route: '',
    socialImage: {
      url: new URL('media/home/wax-heat-and-light.jpg', siteUrl).href,
      alt: 'Four backlit wax samples from Leaving Traces, held by hand to show their textures and translucency.',
    },
    body,
  });
}

function homeRedirectPage() {
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    '  <meta name="robots" content="noindex">',
    '  <link rel="canonical" href="' + siteUrl + '">',
    '  <title>' + homeTitle + '</title>',
    '  <script>location.replace("../" + location.hash);</script>',
    '  <noscript><meta http-equiv="refresh" content="0;url=../"></noscript>',
    '</head>',
    '<body><p><a href="../">Home</a></p></body>',
    '</html>',
    '',
  ].join('\n');
}

function projectIndexCard(project, index, language) {
  const cover = projectCover(project);
  const { width, height } = project.coverSize ?? {};
  const dimensions = width && height ? ' width="' + escape(width) + '" height="' + escape(height) + '"' : '';
  const loading = index >= 4 ? ' loading="lazy"' : '';
  return [
    '      <li>',
    '        <a class="selected-project-card" href="../work/' + localPath(project.slug) + '/">',
    '          <span class="selected-project-image"><img src="' + assetPrefix('../', language) + cover.src + '" alt=""' + dimensions + loading + ' decoding="async"></span>',
    '          <span class="selected-project-caption">',
    '            <span class="selected-project-title" data-project="' + project.slug + '">' + projectListingTitle(project, language) + '</span>',
    '            <span class="selected-project-location">' + escape(project.location) + '</span>',
    '          </span>',
    '        </a>',
    '      </li>',
  ].join('\n');
}

function projectsPage(language, projects) {
  const name = siteName(language);
  const body = [
    '<main id="main-content" class="project-index">',
    '  <section class="editorial-shell project-index-selected" id="project-archive" aria-labelledby="selected-projects">',
    '    <h1 class="sr-only" id="selected-projects">' + t(language, 'Projects', '项目') + '</h1>',
    '    <ul class="selected-projects">',
    ...orderedProjects(projects).map((project, index) => projectIndexCard(project, index, language)),
    '    </ul>',
    '  </section>',
    '</main>',
  ].join('\n');
  return layout({
    title: t(language, 'Projects', '项目') + ' | ' + name,
    description: t(language, 'An index of landscape design and research projects by ' + name + '.', '胡婕雯的景观设计与研究项目索引。'),
    language,
    prefix: '../',
    route: 'projects/',
    body,
  });
}

function aboutPage(language, awardsByYear) {
  const name = siteName(language);
  const body = [
    '<main id="main-content" class="portfolio-shell archive-page about-page">',
    '  <header class="archive-heading about-heading">',
    '    <h1 data-about-reveal>' + t(language, 'About', '关于') + '</h1>',
    '    <div class="about-bio" data-about-reveal data-about-reveal-delay="intro">',
    '      <p class="about-lead">' + t(language,
      'Jiewen Hu is an internationally recognized landscape designer and researcher working across cultural landscapes, collective memory, and material expression. She explores how public spaces can give form to complex histories and foster healing, belonging, and shared experience.',
      '胡婕雯是获得国际认可的景观设计师与研究者，关注文化景观、集体记忆与材料表达。她探索公共空间如何呈现复杂的历史，并为疗愈、归属感与共同体验创造条件。') + '</p>',
    '      <p>' + t(language,
      'Based in Philadelphia, Jiewen is a Landscape Designer II at OLIN. She holds a Master of Landscape Architecture from the University of Pennsylvania.',
      '她常驻费城，在 OLIN 担任二级景观设计师，拥有宾夕法尼亚大学景观建筑硕士学位。') + '</p>',
    '      <p>' + t(language,
      'Her honors include two ASLA National Student Honor Awards, first place in the ASLA Emerging Professionals Design Competition, and a category win in the professional division of the IFLA Global Landscape Architecture Awards. Her projects have also earned first place in World Landscape Architecture’s Design the World You Want competition, the Karl Foerster Commendation at the Peter Joseph Lenné Prize, and a win in the professional Conceptual Landscape category at the BLT Built Design Awards.',
      '她曾两次获得美国景观设计师协会（ASLA）全国学生荣誉奖，在 ASLA 新锐专业人士设计竞赛中获得第一名，并获国际景观设计师联合会（IFLA）全球景观建筑奖专业组类别奖。她的项目还获得了 World Landscape Architecture「设计你向往的世界」竞赛第一名、彼得·约瑟夫·伦内奖卡尔·福尔斯特嘉奖，以及 BLT 建成设计奖专业组概念景观类别奖。') + '</p>',
    t(language,
      '      <p>Her work has been <a href="../press/" aria-label="Press and publications">featured by</a> <em>Landscape Architecture Magazine</em>, ASLA LAND, World Landscape Architecture, Landezine, Penn Weitzman, Archinect, Urbanize LA, and Secret Los Angeles. Her projects have been exhibited in Berlin and Hong Kong, and as part of Melbourne Design Week.</p>',
      '      <p>她的作品曾获 <em>Landscape Architecture Magazine</em>、ASLA LAND、World Landscape Architecture、Landezine、宾大魏茨曼设计学院、Archinect、Urbanize LA 和 Secret Los Angeles <a href="../press/" aria-label="媒体报道与出版">报道</a>，并曾在柏林、香港及墨尔本设计周展出。</p>'),
    '      <div class="about-actions">',
    '        <a href="#awards">' + t(language, 'Recognition', '荣誉') + ' <span aria-hidden="true">↓</span></a>',
    '        ' + cvLink('../', language),
    '      </div>',
    '    </div>',
    '  </header>',
    '  <section class="about-section" aria-labelledby="education">',
    '    <h2 class="section-label" id="education" data-about-reveal data-about-reveal-delay="section">' + t(language, 'Education', '教育经历') + '</h2>',
    '    <div class="about-row" data-about-reveal data-about-reveal-delay="section">',
    '      <p class="about-meta"><time datetime="2024">2024</time><br>' + t(language, 'Philadelphia, PA', '美国宾夕法尼亚州费城') + '</p>',
    '      <div><h3><a href="https://www.design.upenn.edu/yes2024/jiewen-hu">' + t(language, 'University of Pennsylvania', '宾夕法尼亚大学') + '</a></h3><p>' + t(language, 'Master of Landscape Architecture', '景观建筑硕士') + '</p><p>' + t(language, 'Certificate in GIS and Spatial Analysis', '地理信息系统与空间分析证书') + '</p></div>',
    '    </div>',
    '    <div class="about-row additional-profile-row" data-about-reveal><p class="about-meta"><time datetime="2021">2021</time><br>' +
      t(language, 'Hangzhou, China', '中国杭州') + '</p><div><h3>' + t(language, 'Zhejiang University', '浙江大学') +
      '</h3><p>' + t(language, 'Bachelor’s degree in Landscape Gardening', '园林专业学士') + '</p></div></div>',
    '  </section>',
    '  <section class="about-section" aria-labelledby="practice">',
    '    <h2 class="section-label" id="practice" data-about-reveal>' + t(language, 'Practice', '从业经历') + '</h2>',
    '    <div class="about-row" data-about-reveal>',
    '      <p class="about-meta">' + t(language, 'Philadelphia, PA', '美国宾夕法尼亚州费城') + '</p>',
    '      <div><h3><a href="https://theolinstudio.com/jiewen-hu/">OLIN</a></h3><p>' + t(language, 'Landscape Designer II', '二级景观设计师') + '</p></div>',
    '    </div>',
    '    <div class="about-row additional-profile-row" data-about-reveal><p class="about-meta">' + t(language, 'Previous experience', '过往经历') + '</p><div><h3>' +
      t(language, 'SWA Group, Studio Outside, and Jonathan Alderson Landscape Architects', 'SWA Group、Studio Outside 与 Jonathan Alderson Landscape Architects') + '</h3></div></div>',
    '  </section>',
    aboutAwards(language, awardsByYear),
    '</main>',
  ].join('\n');
  return layout({
    title: t(language, 'About', '关于') + ' | ' + name,
    description: t(language, 'Biography, practice, education, awards, and official announcements for Jiewen Hu, a landscape designer based in Philadelphia.', '费城景观设计师胡婕雯的个人简介、从业及教育经历、所获荣誉与官方公告。'),
    language,
    prefix: '../',
    route: 'about/',
    body,
  });
}

const leavingTracesImageAnchors = {
  'signal-valley.webp': 'image-1',
  'cheslen-preserve.webp': 'image-2',
  'choreography-study.webp': 'image-3',
  'sheltering-woodland.webp': 'image-4',
  'sheltering-woodland-section.webp': 'section-2',
  'shadowed-ditch.webp': 'image-5',
  'shadowed-ditch-section.webp': 'section-3',
  'wax-heat-and-light.webp': 'material-study',
  'storytelling-center.webp': 'storytelling-center',
};

function projectDrawing(project, slide, index, language) {
  const id = 'slide-' + (index === 0 ? 1 : index + 2);
  const path = assetPrefix('../../', language) + projectMedia(project, slide.file);
  const overview = t(language, 'Project overview', '项目概览');
  const label = slide.label && slide.label !== overview ? slide.label : slide.alt;
  const caption = slide.caption === overview ? '' : slide.caption ?? label;
  const imageLoading = index === 0 ? ' fetchpriority="high"' : ' loading="lazy"';
  const aliases = [
    index === 1 ? 'drawings-title' : '',
    project.slug === 'leaving-traces' ? leavingTracesImageAnchors[slide.file] : '',
  ].filter(Boolean).join(' ');
  const narrative = index === project.slides.length - 1 && project.narrative?.paragraphs?.length
    ? ' <button type="button" class="narrative-trigger requires-js" data-narrative aria-haspopup="dialog" aria-controls="project-narrative">' + t(language, 'Read narrative', '阅读项目叙事') + '</button>'
    : '';
  return {
    id,
    label,
    html: [
      '    <figure class="drawing-slide" id="' + id + '" data-slide' + (aliases ? ' data-slide-aliases="' + aliases + '"' : '') + '>',
      '      <a class="drawing-link" href="' + path + '">',
      '        <img src="' + path + '" alt="' + escape(slide.alt) + '" decoding="async"' + imageLoading + '>',
      '      </a>',
      caption || narrative ? '      <figcaption class="image-caption">' + escape(caption) + narrative + '</figcaption>' : '',
      '    </figure>',
    ].filter(Boolean).join('\n'),
  };
}

function detailRow(label, value) {
  return '        <div><dt>' + escape(label) + '</dt><dd>' + escape(value) + '</dd></div>';
}

function projectInformation(project, language) {
  const basicDetails = [
    { label: t(language, 'Location', '地点'), value: project.location },
    { label: t(language, 'Year', '年份'), value: project.year },
  ].filter(({ value }) => value);
  const credits = (project.credits ?? []).filter(({ label }) => (
    !basicDetails.some((detail) => detail.label.toLowerCase() === label.toLowerCase())
  ));
  const awards = (project.awards ?? []).map(({ label, distinction, url }) => {
    const display = escape(distinction ? label + ' — ' + distinction : label);
    return '        <li>' + (url ? '<a href="' + safeUrl(url) + '">' + display + '</a>' : display) + '</li>';
  });
  return [
    '      <p class="project-description">' + escape(project.summary) + '</p>',
    '      <dl class="project-credits">',
    ...[...basicDetails, ...credits].map(({ label, value }) => detailRow(label, value)),
    '      </dl>',
    awards.length ? '      <div class="project-awards"><h3>' + t(language, 'Recognition', '荣誉') + '</h3><ul>\n' + awards.join('\n') + '\n      </ul></div>' : '',
  ].filter(Boolean).join('\n');
}

function projectStorySlide(project, language) {
  const narrative = project.narrative;
  const aliases = 'slide-2 statement-title' + (project.slug === 'leaving-traces' ? ' project-introduction' : '');
  return {
    id: 'story',
    label: t(language, 'Project statement', '项目说明'),
    html: [
      '    <section class="story-slide" id="story" data-slide data-slide-aliases="' + aliases + '" aria-labelledby="statement-title">',
      '      <div class="story-content">',
      '        <h2 id="statement-title">' + escape(project.storyTitle || project.title) + '</h2>',
      paragraphs(project.story?.length ? project.story : [project.summary]),
      narrative?.paragraphs?.length ? [
        '        <details class="story-narrative">',
        '          <summary>' + escape(narrative.title || t(language, 'Read the full narrative', '阅读完整项目叙事')) + '</summary>',
        paragraphs(narrative.paragraphs),
        '        </details>',
      ].join('\n') : '',
      '      </div>',
      '    </section>',
    ].filter(Boolean).join('\n'),
  };
}

function projectNarrativeDialog(narrative, language) {
  if (!narrative?.paragraphs?.length) return '';
  return [
    '  <dialog class="narrative-dialog" id="project-narrative" aria-labelledby="narrative-title">',
    '    <div class="narrative-panel">',
    '      <form method="dialog" class="info-close"><button type="submit" aria-label="' + t(language, 'Close narrative', '关闭项目叙事') + '">×</button></form>',
    '      <article class="story-content">',
    '        <h2 id="narrative-title">' + escape(narrative.title || t(language, 'Project narrative', '项目叙事')) + '</h2>',
    paragraphs(narrative.paragraphs),
    '      </article>',
    '    </div>',
    '  </dialog>',
  ].join('\n');
}

function projectBookSlide(project, drawings, language) {
  const { book } = project;
  const start = project.slides.findIndex(({ file }) => file === book.front);
  const end = project.slides.findIndex(({ file }) => file === book.back);
  if (start < 0 || end <= start) throw new Error('Invalid book page order for ' + project.slug);
  const pages = project.slides.slice(start, end + 1);
  const aliases = drawings.slice(start, end + 1).map(({ id }) => id);
  if (start <= 1 && end >= 1) aliases.push('drawings-title');
  const slide = {
    id: 'project-book',
    label: book.label,
    html: [
      '    <section class="project-book-slide" id="project-book" data-slide data-project-book data-book-title="' + escape(project.title) + '" data-slide-aliases="' + aliases.join(' ') + '" aria-labelledby="project-book-title">',
      '      <h2 class="sr-only" id="project-book-title">' + escape(book.label) + '</h2>',
      '      <div data-book-reader></div>',
      '      <ol class="project-book-pages" data-book-pages>',
      ...pages.map(({ file, label, alt }, index) => {
        const kind = index === 0 ? 'cover' : index === pages.length - 1 ? 'backcover' : 'spread';
        const width = kind === 'spread' ? book.spreadWidth : book.pageWidth;
        return '        <li><a href="' + assetPrefix('../../', language) + projectMedia(project, file) + '" data-book-kind="' + kind +
          '" data-book-width="' + width + '" data-book-height="' + book.height + '" data-book-alt="' + escape(alt) + '">' + escape(label || alt) + '</a></li>';
      }),
      '      </ol>',
      '    </section>',
    ].join('\n'),
  };
  return [slide, ...drawings.slice(0, start), ...drawings.slice(end + 1)];
}

function projectPage(project, language) {
  const illustrations = project.slides.map((slide, index) => projectDrawing(project, slide, index, language));
  const [lead, ...drawings] = project.book ? projectBookSlide(project, illustrations, language) : illustrations;
  const slides = [lead, projectStorySlide(project, language), ...drawings];
  const info = projectInformation(project, language);
  const cover = projectCover(project);
  const body = [
    '<main id="main-content" class="project-page" data-gallery>',
    '  <h1 class="sr-only" id="gallery-title" tabindex="-1">' + escape(project.title) + '</h1>',
    '  <p class="sr-only" data-gallery-status aria-live="polite" aria-atomic="true"></p>',
    '  <section id="details-title" class="project-info-fallback editorial-shell" aria-labelledby="fallback-info-title">',
    '    <h2 id="fallback-info-title">' + escape(project.title) + '</h2>',
    project.subtitle ? '    <p>' + escape(project.subtitle) + '</p>' : '',
    info,
    '  </section>',
    '  <div class="project-slides">',
    ...slides.map(({ html }) => html),
    '    <div class="gallery-arrows requires-js" data-gallery-arrows role="group" aria-label="' + t(language, 'Slide controls', '幻灯片控制') + '">',
    '      <button type="button" data-prev aria-label="' + t(language, 'Previous slide', '上一张') + '"><svg viewBox="0 0 16 20" aria-hidden="true"><path d="m11 3-7 7 7 7"/></svg></button>',
    '      <button type="button" data-next aria-label="' + t(language, 'Next slide', '下一张') + '"><svg viewBox="0 0 16 20" aria-hidden="true"><path d="m5 3 7 7-7 7"/></svg></button>',
    '    </div>',
    '  </div>',
    '  <nav class="slide-navigation" aria-label="' + t(language, 'Project slides', '项目幻灯片') + '">',
    ...slides.map(({ id, label }, index) => {
      const position = t(language, 'Slide ' + (index + 1) + ' of ' + slides.length + ': ', '第 ' + (index + 1) + ' 张，共 ' + slides.length + ' 张：');
      return '    <a class="slide-dot" href="#' + id + '" data-slide-link aria-label="' +
        position + escape(label) + '"><span aria-hidden="true"></span></a>';
    }),
    '  </nav>',
    '  <footer class="project-footer requires-js">',
    '    <div class="project-caption">',
    '      <p class="project-caption-title">' + escape(project.title) + '</p>',
    project.location ? '      <p class="project-caption-meta">' + escape(project.location) + '</p>' : '',
    '    </div>',
    '  </footer>',
    '  <dialog id="project-info" class="project-info" aria-labelledby="project-info-title">',
    '    <div class="intro-panel">',
    '      <form method="dialog" class="info-close"><button type="submit" aria-label="' + t(language, 'Close introduction', '关闭项目简介') + '" autofocus>×</button></form>',
    '      <div class="intro-inner">',
    '        <div class="intro-heading">',
    '          <h2 id="project-info-title">' + escape(project.title) + '</h2>',
    project.subtitle ? '          <p class="project-discipline">' + escape(project.subtitle) + '</p>' : '',
    '        </div>',
    info,
    '        <form method="dialog" class="enter-project"><button type="submit">' + t(language, 'View project', '查看项目') + ' <span aria-hidden="true">↓</span></button></form>',
    '      </div>',
    '    </div>',
    '  </dialog>',
    projectNarrativeDialog(project.narrative, language),
    '</main>',
  ].filter(Boolean).join('\n');
  return layout({
    title: project.title + ' | ' + siteName(language),
    description: project.summary,
    language,
    prefix: '../../',
    route: 'work/' + project.slug + '/',
    socialImage: { url: new URL(cover.src, siteUrl).href, alt: cover.alt },
    hasBook: Boolean(project.book),
    body,
  });
}

function notFoundPage(language) {
  const title = t(language, 'Page not found', '页面未找到');
  return layout({
    title: title + ' | ' + siteName(language),
    description: t(language, 'This page could not be found.', '找不到该页面。'),
    prefix: '/' + languagePath(language),
    language,
    notFound: true,
    body: [
      '<main id="main-content" class="press-page not-found">',
      '  <div class="press-intro">',
      '    <h1>' + title + '</h1>',
      '    <p><a href="/' + languagePath(language) + 'projects/">' + t(language, 'Return to projects', '返回项目列表') + '</a></p>',
      '  </div>',
      '</main>',
    ].join('\n'),
  });
}

function awardRow({ award, project }, year, language) {
  const url = safeUrl(award.url);
  const summary = award.summary ?? award.distinction ?? '';
  const projectPath = project ? '../work/' + localPath(project.slug) + '/' : '';
  const linkedTitle = project && t(language,
    [project.title, project.title.split(':')[0]].find((title) => summary.startsWith(title + ' ')),
    ['《' + project.title + '》', project.title].find((title) => summary.startsWith(title)));
  const description = linkedTitle
    ? '<a class="project-link" href="' + projectPath + '">' + escape(linkedTitle) + '</a>' +
      escape(summary.slice(linkedTitle.length))
    : escape(summary);
  const yearLabel = year === 'Undated'
    ? '<span class="about-meta">' + t(language, 'Undated', '日期未注明') + '</span>'
    : '<time class="about-meta" datetime="' + year + '">' + year + '</time>';
  const official = url
    ? '<a class="award-organization" href="' + url + '">' +
      escape(award.organization || t(language, 'Official award page', '奖项官方页面')) + '</a>'
    : award.organization ? '<span class="award-organization">' + escape(award.organization) + '</span>' : '';
  const links = (award.announcements ?? []).map(({ label, url }) => (
    '              <li><a href="' + safeUrl(url) + '">' + escape(label) + '</a></li>'
  ));
  if (project && !linkedTitle) {
    links.push('              <li><a class="project-link" href="' + projectPath + '">' + escape(project.title) + '</a></li>');
  }
  return [
    '        <li class="about-row award-row" data-about-reveal>',
    '          ' + yearLabel,
    '          <div class="award-details">',
    '            <h3 class="award-name">' + escape(award.headline ?? award.label) + '</h3>',
    official ? '            <p class="award-organizer">' + official + '</p>' : '',
    summary && summary !== '-' && summary !== award.label ? '            <p class="award-distinction">' + description + '</p>' : '',
    ...(links.length ? ['            <ul class="award-announcements">', ...links, '            </ul>'] : []),
    '          </div>',
    '        </li>',
  ].filter(Boolean).join('\n');
}

function aboutAwards(language, awardsByYear) {
  const sections = [...awardsByYear.entries()].sort(([a], [b]) => {
    if (a === 'Undated') return 1;
    if (b === 'Undated') return -1;
    return Number(b) - Number(a);
  }).map(([year, entries]) => [
    '    <section class="about-award-year" id="awards-' + year + '" aria-label="' + t(language, year + ' recognition', year === 'Undated' ? '日期未注明的荣誉' : year + ' 年荣誉') + '">',
    '      <ul class="award-entries">',
    ...entries.map((entry) => awardRow(entry, year, language)),
    '      </ul>',
    '    </section>',
  ].join('\n'));
  return [
    '  <section class="about-section about-awards" id="recognition" aria-labelledby="awards">',
    '    <h2 class="section-label" id="awards" data-about-reveal>' + t(language, 'Recognition', '荣誉') + '</h2>',
    '    <div class="about-award-years">',
    sections.length ? sections.join('\n') : '      <p>' + t(language, 'No awards are listed.', '暂无荣誉记录。') + '</p>',
    '    </div>',
    '  </section>',
  ].join('\n');
}

function awardsRedirectPage(language) {
  return [
    '<!doctype html>',
    '<html lang="' + language + '">',
    '<head>',
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    '  <meta name="robots" content="noindex">',
    '  <link rel="canonical" href="' + new URL(languagePath(language) + 'about/', siteUrl).href + '">',
    '  <title>' + t(language, 'Awards', '荣誉') + ' | ' + siteName(language) + '</title>',
    '  <script>',
    '    const awardYear = /^#awards-(?:[0-9]{4}|Undated)$/.test(location.hash);',
    '    location.replace("../about/" + (awardYear ? location.hash : "#awards"));',
    '  </script>',
    '  <noscript><meta http-equiv="refresh" content="0;url=../about/#awards"></noscript>',
    '</head>',
    '<body><p><a href="../about/#awards">' + t(language, 'Awards &amp; Official Announcements', '荣誉与官方公告') + '</a></p></body>',
    '</html>',
    '',
  ].join('\n');
}

function pressDate(entry, language) {
  const locale = t(language, 'en-US', 'zh-CN');
  const date = entry.date || entry.year;
  if (!date) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const formatter = new Intl.DateTimeFormat(locale, {
      timeZone: 'UTC',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    if (entry.endDate) return escape(formatter.formatRange(new Date(date), new Date(entry.endDate)));
    return '<time datetime="' + escape(date) + '">' + escape(formatter.format(new Date(date))) + '</time>';
  }
  if (/^\d{4}-\d{2}$/.test(date)) {
    const formatted = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', month: 'short', year: 'numeric' }).format(new Date(date + '-01'));
    return '<time datetime="' + escape(date) + '">' + escape(formatted) + '</time>';
  }
  return escape(/^\d{4}$/.test(date) ? t(language, date, date + '年') : date);
}

function pressEntry(entry, language) {
  const date = pressDate(entry, language);
  const dateNote = entry.dateNote ? '<span class="coverage-date-note">' + escape(entry.dateNote) + '</span>' : '';
  const url = safeUrl(entry.url);
  if (!url) throw new Error('Press entries require a source URL: ' + entry.title);
  return [
    '      <li class="press-entry coverage-row" data-press-publisher="' + escape(entry.publisher) + '">',
    '        <p class="coverage-date">' + date + dateNote + '</p>',
    '        <div class="coverage-story">',
    '          <h3 class="press-title"><a href="' + url + '">' + escape(entry.title) + '</a></h3>',
    entry.description ? '          <p>' + escape(entry.description) + '</p>' : '',
    '        </div>',
    '        <p class="coverage-publisher">' + escape(entry.publisher) + '</p>',
    '      </li>',
  ].filter(Boolean).join('\n');
}

function pressFilter(id, label, fallback, options) {
  return [
    '      <label class="press-filter" for="' + id + '">',
    '        ' + label,
    '        <span class="press-filter-control">',
    '          <select id="' + id + '">',
    '            <option value="">' + fallback + '</option>',
    ...options.map(([value, text]) => '            <option value="' + escape(value) + '">' + escape(text) + '</option>'),
    '          </select>',
    '        </span>',
    '      </label>',
  ];
}

function pressPage(language, press) {
  const name = siteName(language);
  const yearLabel = (year) => t(language, year, year === 'Undated' ? '日期未注明' : year + '年');
  const years = new Map();
  const publishers = new Set();
  for (const entry of press) {
    const year = String(entry.date ?? entry.year ?? '').match(/^\d{4}(?=-|$)/)?.[0] ?? 'Undated';
    if (!years.has(year)) years.set(year, []);
    years.get(year).push(entry);
    if (entry.publisher) publishers.add(entry.publisher);
  }
  const body = [
    '<main id="main-content" class="press-page archive-page" data-press-index>',
    '  <header class="archive-heading press-heading">',
    '    <h1>' + t(language, 'Press', '报道') + '</h1>',
    '    <div class="press-filters" data-press-filters role="group" aria-label="' + t(language, 'Filter the press archive', '筛选报道') + '" hidden>',
    ...pressFilter('press-year', t(language, 'Year', '年份'), t(language, 'All years', '所有年份'), [...years.keys()].map((year) => [year, yearLabel(year)])),
    ...pressFilter('press-publisher', t(language, 'Publisher', '发布机构'), t(language, 'All publishers', '所有发布机构'),
      [...publishers].sort((a, b) => a.localeCompare(b, language)).map((publisher) => [publisher, publisher])),
    '    </div>',
    '  </header>',
    '  <p class="sr-only" data-press-status role="status"></p>',
    '  <p class="press-empty" data-press-empty hidden>' + t(language, 'No press entries match these filters.', '没有符合筛选条件的报道。') + '</p>',
    ...Array.from(years, ([year, entries]) => [
      '  <section class="press-group" data-press-year="' + escape(year) + '" aria-labelledby="press-' + escape(year) + '">',
      '    <h2 class="section-label" id="press-' + escape(year) + '">' + escape(yearLabel(year)) + '</h2>',
      '    <ul class="press-list">',
      ...entries.map((entry) => pressEntry(entry, language)),
      '    </ul>',
      '  </section>',
    ].join('\n')),
    '</main>',
  ].join('\n');
  return layout({
    title: t(language, 'Press', '报道') + ' | ' + name,
    description: t(language, 'Press, publications, and official coverage featuring landscape work by ' + name + '.', '收录胡婕雯景观设计作品的媒体报道、出版物与官方公告。'),
    language,
    prefix: '../',
    route: 'press/',
    body,
  });
}

function noteDate(date, language) {
  const label = new Intl.DateTimeFormat(language, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date));
  return '<time datetime="' + escape(date) + '">' + escape(label) + '</time>';
}

function noteLinkRenderer(references, language) {
  if (!references?.length) return escape;
  const destinations = new Map(references.map(({ en, zh, url }) => [t(language, en, zh), safeUrl(url)]));
  const anchors = [...destinations.keys()].sort((a, b) => b.length - a.length).map((anchor) => anchor.replace(/[.*+?^{}$()|[\]\\]/g, '\\$&'));
  const pattern = new RegExp('(' + anchors.join('|') + ')');
  return (text) => text.split(pattern).map((fragment, index) => {
    const label = escape(fragment);
    const href = index % 2 === 1 ? destinations.get(fragment) : undefined;
    if (!href) return label;
    destinations.delete(fragment);
    return '<a href="' + href + '">' + label + '</a>';
  }).join('');
}

function noteText(parts, renderText = escape) {
  return parts.map((part) => {
    if (typeof part === 'string') return renderText(part);
    let html = renderText(part.text);
    if (part.italic) html = '<em>' + html + '</em>';
    if (part.bold) html = '<strong>' + html + '</strong>';
    return html;
  }).join('');
}

function noteRoute(note) {
  return 'notes/' + encodeURIComponent(note.slug) + '/';
}

function noteBlock(block, mediaPrefix, renderText) {
  if (block.type === 'heading') return '    <h2>' + escape(block.text) + '</h2>';
  if (block.type === 'paragraph') return '    <p>' + noteText(block.text, renderText) + '</p>';
  if (block.type === 'figure') {
    const image = mediaPrefix + localPath(block.file);
    return [
      '    <figure>',
      '      <img src="' + image + '" width="' + escape(block.width) + '" height="' + escape(block.height) +
        '" alt="' + escape(block.alt) + '" loading="lazy" decoding="async">',
      '      <figcaption>' + noteText(block.caption, renderText) + '</figcaption>',
      '    </figure>',
    ].join('\n');
  }
  throw new Error('Unknown note block type: ' + block.type);
}

function notePage(note, language) {
  const translation = noteTranslations[note.slug];
  const localized = language === 'zh-Hans' ? translation : undefined;
  const { title, byline, description } = localized ?? note;
  const route = noteRoute(note);
  const prefix = '../../';
  const mediaPrefix = assetPrefix(prefix, language) + 'media/' + route;
  // Keep editorial links separate from the text imported from the source document.
  const renderText = noteLinkRenderer(note.references, language);
  const blocks = localized
    ? note.blocks.map((block, index) => ({ ...block, ...localized.blocks[index] }))
    : note.blocks;
  const body = [
    '<main id="main-content" class="archive-page">',
    '  <article class="note-article">',
    '    <header>',
    '      <h1>' + escape(title) + '</h1>',
    '      <p class="note-byline">' + escape(byline) + '</p>',
    '      ' + noteDate(note.date, language),
    '    </header>',
    ...blocks.map((block) => noteBlock(block, mediaPrefix, renderText)),
    '    <p class="note-back"><a href="../">' + t(language, 'Back to Notes', '返回随笔') + '</a></p>',
    '  </article>',
    '</main>',
  ].join('\n');
  return layout({
    title: title + ' | ' + siteName(language),
    description,
    language,
    prefix,
    route,
    alternateRoute: translation ? route : 'notes/',
    body,
  });
}

function notesPage(language) {
  const heading = t(language, 'Notes', '随笔');
  const body = [
    '<main id="main-content" class="archive-page">',
    '  <header class="archive-heading"><h1>' + heading + '</h1></header>',
    ...(notes.length ? [
      '  <ul class="notes-list">',
      ...notes.map((note) => {
        const translation = language === 'zh-Hans' ? noteTranslations[note.slug] : undefined;
        const englishOriginal = language === 'zh-Hans' && !translation;
        const href = (englishOriginal ? assetPrefix('../', language) : '../') + noteRoute(note);
        return [
          '    <li>',
          '      ' + noteDate(note.date, language),
          '      <div>',
          '        <h2' + (englishOriginal ? ' lang="en"' : '') + '><a href="' + href + '">' +
            escape(translation?.title ?? note.title) + '</a></h2>',
          ...(englishOriginal ? ['        <p>英文原文</p>'] : []),
          '      </div>',
          '    </li>',
        ].join('\n');
      }),
      '  </ul>',
    ] : ['  <p>' + t(language, 'No notes yet.', '暂无随笔。') + '</p>']),
    '</main>',
  ].join('\n');
  return layout({
    title: heading + ' | ' + siteName(language),
    description: t(language, 'Notes by Jiewen Hu.', '胡婕雯的随笔。'),
    language,
    prefix: '../',
    route: 'notes/',
    body,
  });
}

function contactPage(language) {
  const name = siteName(language);
  const email = 'jiewen.hu@hotmail.com';
  const instagram = 'jiewenhu59';
  const linkedIn = safeUrl('https://www.linkedin.com/in/jiewen-hu-3b416222b/');
  const body = [
    '<main id="main-content" class="contact-page editorial-shell">',
    '  <h1>' + t(language, 'Contact', '联系') + '</h1>',
    '  <dl class="contact-links">',
    '    <div><dt>' + t(language, 'Email', '电子邮箱') + '</dt><dd><a href="mailto:' + escape(email) + '">' + escape(email) + '</a></dd></div>',
    '    <div><dt>Instagram</dt><dd><a href="' + safeUrl('https://www.instagram.com/' + instagram + '/') + '">@' + escape(instagram) + '</a></dd></div>',
    '    <div><dt>LinkedIn</dt><dd><a href="' + linkedIn + '">' + name + '</a></dd></div>',
    '  </dl>',
    philadelphiaClock(language, '  '),
    '</main>',
  ].join('\n');
  return layout({
    title: t(language, 'Contact', '联系') + ' | ' + name,
    description: t(language, 'Professional contact and profile links for ' + name + ', a landscape designer based in Philadelphia.', '费城景观设计师胡婕雯的联系信息和社交账号。'),
    language,
    prefix: '../',
    route: 'contact/',
    body,
  });
}

function sitemap() {
  const paths = ['projects/', 'notes/', 'about/', 'contact/', ...(press.length ? ['press/'] : []), ...projects.map(({ slug }) => 'work/' + slug + '/')];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    '  <url><loc>' + escape(siteUrl) + '</loc></url>',
    ...languages.flatMap((language) => [...paths, ...notesIn(language).map(noteRoute)].map((path) =>
      '  <url><loc>' + escape(new URL(languagePath(language) + path, siteUrl).href) + '</loc></url>')),
    '</urlset>',
    '',
  ].join('\n');
}

function collectAwards(projects, honors) {
  const awardsByYear = new Map();

  function addAward(award, project) {
    if (!award.label?.trim() || award.label.trim() === '-') return;
    const year = [award.year, project?.year].map((value) => String(value ?? '').trim())
      .find((value) => /^\d{4}$/.test(value)) || 'Undated';
    if (!awardsByYear.has(year)) awardsByYear.set(year, []);
    awardsByYear.get(year).push({ award, project });
  }

  for (const project of projects) {
    for (const award of project.awards ?? []) addAward(award, project);
  }
  for (const honor of honors) addAward(honor);
  return awardsByYear;
}

function withTranslation(source, translation) {
  if (translation === undefined) return source;
  if (Array.isArray(source) && Array.isArray(translation)) {
    return source.map((item, index) => withTranslation(item, translation[index]));
  }
  if (source && translation && typeof source === 'object' && typeof translation === 'object') {
    return Object.fromEntries(Object.keys({ ...source, ...translation }).map((key) =>
      [key, withTranslation(source[key], translation[key])]));
  }
  return translation;
}

const slugs = new Set();
for (const project of projects) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug) || slugs.has(project.slug)) {
    throw new Error('Missing, invalid or duplicate project slug: ' + project.slug);
  }
  if (!project.title || !project.slides?.length) {
    throw new Error('Expected a title and at least one slide for ' + project.slug);
  }
  slugs.add(project.slug);
}
const noteSlugs = new Set();
for (const note of noteRecords) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(note.slug) || noteSlugs.has(note.slug)) {
    throw new Error('Missing, invalid or duplicate note slug: ' + note.slug);
  }
  noteSlugs.add(note.slug);
  const translation = noteTranslations[note.slug];
  if (translation && (translation.blocks?.length !== note.blocks.length ||
      translation.blocks.some((block, index) => block.type !== note.blocks[index].type))) {
    throw new Error('Mismatched translated note structure for ' + note.slug);
  }
}
const notes = noteRecords.toSorted((a, b) => b.date.localeCompare(a.date));

function notesIn(language) {
  return language === 'en' ? notes : notes.filter((note) => noteTranslations[note.slug]);
}

const press = pressRecords
  .map((entry) => ({ ...entry, publisher: String(entry.publisher ?? '').trim() }))
  .sort((a, b) => String(b.date ?? b.year ?? '').localeCompare(String(a.date ?? a.year ?? '')));

async function writePage(path, html) {
  const destination = join(docs, path);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, html, 'utf8');
}

function writeLocale(language) {
  const localePrefix = languagePath(language);
  const localizedProjects = language === 'en' ? projects
    : projects.map((project) => withTranslation(project, projectTranslations[project.slug]));
  const localizedPress = language === 'en' ? press
    : press.map((entry) => withTranslation(entry, pressTranslations[entry.url]));
  const localizedHonors = language === 'en' ? honors
    : honors.map((honor) => withTranslation(honor, honorTranslations[honor.url]));
  const awardsByYear = collectAwards(localizedProjects, localizedHonors);
  const write = (path, html) => writePage(localePrefix + path, html);
  return [
    write('projects/index.html', projectsPage(language, localizedProjects)),
    write('notes/index.html', notesPage(language)),
    ...notesIn(language).map((note) => write(noteRoute(note) + 'index.html', notePage(note, language))),
    write('about/index.html', aboutPage(language, awardsByYear)),
    write('contact/index.html', contactPage(language)),
    write('awards/index.html', awardsRedirectPage(language)),
    ...(press.length ? [write('press/index.html', pressPage(language, localizedPress))] : []),
    ...localizedProjects.map((project) => write('work/' + project.slug + '/index.html', projectPage(project, language))),
    write('404.html', notFoundPage(language)),
  ];
}

await Promise.all([
  writePage('index.html', homePage()),
  writePage('zh/index.html', homeRedirectPage()),
  ...languages.flatMap(writeLocale),
  writePage('sitemap.xml', sitemap()),
  writePage('archive-version.json', JSON.stringify(archiveVersions, null, 2) + '\n'),
]);

const pagesPerLanguage = projects.length + 7 + Number(press.length > 0);
const pageCount = languages.length * pagesPerLanguage + languages.flatMap(notesIn).length;
console.log('Built ' + pageCount + ' HTML pages and sitemap.');

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SITE_ORIGIN = 'https://corecty.github.io';
const SITE_BASE = '/kakemiru-legal/';
const TYPES = [
  ['terms', 'terms'],
  ['privacy', 'privacy'],
  ['community', 'community'],
  ['ai_disclaimer', 'ai'],
  ['commercial_disclosure', 'commercial'],
];

const data = JSON.parse(
  await readFile(path.join(ROOT, 'data/legal-documents.json'), 'utf8'),
);

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function absoluteUrl(relativePath) {
  return new URL(relativePath, `${SITE_ORIGIN}${SITE_BASE}`).href;
}

function stylesheetPath(canonicalPath) {
  const depth = canonicalPath.split('/').filter(Boolean).length;
  return `${'../'.repeat(depth)}styles.css`;
}

function pageHead({ language, title, canonicalPath, alternateJa, alternateEn }) {
  return `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <link rel="canonical" href="${absoluteUrl(canonicalPath)}">
  <link rel="alternate" hreflang="ja" href="${absoluteUrl(alternateJa)}">
  <link rel="alternate" hreflang="en" href="${absoluteUrl(alternateEn)}">
  <link rel="alternate" hreflang="x-default" href="${absoluteUrl('')}">
  <link rel="stylesheet" href="${stylesheetPath(canonicalPath)}">
</head>`;
}

function languageSwitcher(language, jaPath, enPath) {
  const jaCurrent = language === 'ja' ? ' aria-current="page"' : '';
  const enCurrent = language === 'en' ? ' aria-current="page"' : '';
  return `<nav class="language-switcher" aria-label="${language === 'ja' ? '言語選択' : 'Language selection'}">
        <a href="${jaPath}" hreflang="ja" lang="ja"${jaCurrent}>日本語</a>
        <span aria-hidden="true">/</span>
        <a href="${enPath}" hreflang="en" lang="en"${enCurrent}>English</a>
      </nav>`;
}

function documentLinks(language, prefix = './') {
  return TYPES.map(([type, slug]) => {
    const document = data.documents[language][type];
    return `        <li><a href="${prefix}${slug}/">${escapeHtml(document.title)}</a></li>`;
  }).join('\n');
}

function renderLanguageIndex(language) {
  const isJapanese = language === 'ja';
  const title = isJapanese ? 'カケミル 法務文書' : 'Kakemiru Legal Documents';
  const introduction = isJapanese
    ? '確認する文書を選択してください。'
    : 'Select a document to review.';
  const canonicalPath = `${language === 'ja' ? 'jp' : 'en'}/`;
  return `${pageHead({
    language,
    title,
    canonicalPath,
    alternateJa: 'jp/',
    alternateEn: 'en/',
  })}
<body>
  <main class="site-shell">
    <header class="site-header">
      <div>
        <a class="brand" href="../">Kakemiru</a>
        <h1>${escapeHtml(title)}</h1>
      </div>
      ${languageSwitcher(language, '../jp/', '../en/')}
    </header>
    <section class="document-index" aria-labelledby="documents-heading">
      <h2 id="documents-heading">${escapeHtml(introduction)}</h2>
      <ul>
${documentLinks(language)}
      </ul>
    </section>
  </main>
</body>
</html>
`;
}

function renderDocumentPage(language, type, slug) {
  const isJapanese = language === 'ja';
  const document = data.documents[language][type];
  const languageDirectory = isJapanese ? 'jp' : 'en';
  const otherDirectory = isJapanese ? 'en' : 'jp';
  const canonicalPath = `${languageDirectory}/${slug}/`;
  const alternateJa = `jp/${slug}/`;
  const alternateEn = `en/${slug}/`;
  const versionLabel = isJapanese ? 'バージョン' : 'Version';
  const effectiveDateLabel = isJapanese ? '施行日' : 'Effective date';
  const allDocumentsLabel = isJapanese ? '法務文書一覧' : 'All legal documents';
  const pageTitle = `${document.title} | Kakemiru`;

  return `${pageHead({
    language,
    title: pageTitle,
    canonicalPath,
    alternateJa,
    alternateEn,
  })}
<body>
  <main class="site-shell">
    <header class="site-header">
      <a class="brand" href="../">Kakemiru</a>
      ${languageSwitcher(language, `../../jp/${slug}/`, `../../en/${slug}/`)}
    </header>
    <article class="legal-document">
      <a class="back-link" href="../">${escapeHtml(allDocumentsLabel)}</a>
      <h1>${escapeHtml(document.title)}</h1>
      <dl class="document-meta">
        <div><dt>${escapeHtml(versionLabel)}</dt><dd>${escapeHtml(document.version)}</dd></div>
        <div><dt>${escapeHtml(effectiveDateLabel)}</dt><dd>${escapeHtml(document.effectiveDate)}</dd></div>
      </dl>
      <pre class="document-body">${escapeHtml(document.body)}</pre>
    </article>
  </main>
</body>
</html>
`;
}

function renderRootIndex() {
  return `${pageHead({
    language: 'ja',
    title: 'カケミル 法務文書 / Kakemiru Legal Documents',
    canonicalPath: '',
    alternateJa: 'jp/',
    alternateEn: 'en/',
  })}
<body>
  <main class="site-shell language-landing">
    <p class="brand">Kakemiru</p>
    <h1>法務文書 / Legal Documents</h1>
    <nav aria-label="Language selection">
      <a href="./jp/" lang="ja">日本語</a>
      <a href="./en/" lang="en">English</a>
    </nav>
  </main>
</body>
</html>
`;
}

function renderLegacyRedirect(slug) {
  const target = `../jp/${slug}/`;
  return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>カケミル 法務文書</title>
  <meta http-equiv="refresh" content="0; url=${target}">
  <link rel="canonical" href="${absoluteUrl(`jp/${slug}/`)}">
  <link rel="alternate" hreflang="ja" href="${absoluteUrl(`jp/${slug}/`)}">
  <link rel="alternate" hreflang="en" href="${absoluteUrl(`en/${slug}/`)}">
  <link rel="stylesheet" href="../styles.css">
</head>
<body>
  <main class="site-shell redirect-page">
    <p><a href="${target}">日本語版の法務文書へ移動します。</a></p>
  </main>
</body>
</html>
`;
}

const styles = `:root {
  color-scheme: light;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Hiragino Sans", "Yu Gothic", sans-serif;
  color: #17231f;
  background: #f5f8f6;
}

* {
  box-sizing: border-box;
}

html {
  overflow-wrap: anywhere;
}

body {
  margin: 0;
  min-width: 0;
  line-height: 1.75;
}

a {
  color: #08784b;
  text-underline-offset: 0.18em;
}

.site-shell {
  width: min(100% - 32px, 820px);
  margin-inline: auto;
  padding-block: 32px 72px;
}

.site-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 36px;
}

.brand {
  display: inline-block;
  color: #17231f;
  font-size: 1rem;
  font-weight: 750;
  text-decoration: none;
}

h1 {
  margin: 10px 0 0;
  font-size: clamp(1.75rem, 5vw, 2.45rem);
  line-height: 1.3;
}

h2 {
  margin-top: 0;
  font-size: 1.1rem;
  font-weight: 650;
}

.language-switcher {
  display: flex;
  flex: 0 0 auto;
  gap: 10px;
  align-items: center;
}

.language-switcher a[aria-current="page"] {
  color: #17231f;
  font-weight: 750;
  text-decoration: none;
}

.document-index {
  padding: 28px;
  border: 1px solid #dce5e0;
  border-radius: 8px;
  background: #fff;
}

.document-index ul {
  display: grid;
  gap: 14px;
  margin: 24px 0 0;
  padding-left: 1.35rem;
}

.legal-document {
  padding: 32px;
  border: 1px solid #dce5e0;
  border-radius: 8px;
  background: #fff;
}

.back-link {
  display: inline-block;
  margin-bottom: 18px;
}

.document-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 28px;
  margin: 18px 0 34px;
  color: #52615a;
  font-size: 0.92rem;
}

.document-meta div {
  display: flex;
  gap: 0.45em;
}

.document-meta dt {
  font-weight: 700;
}

.document-meta dd {
  margin: 0;
}

.document-body {
  margin: 0;
  max-width: 100%;
  overflow: visible;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  word-break: normal;
  font: inherit;
  line-height: 1.85;
}

.language-landing {
  min-height: 100vh;
  display: grid;
  align-content: center;
}

.language-landing nav {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 28px;
}

.language-landing nav a {
  min-width: 140px;
  padding: 14px 20px;
  border: 1px solid #b8cbc1;
  border-radius: 6px;
  background: #fff;
  font-weight: 750;
  text-align: center;
  text-decoration: none;
}

.redirect-page {
  min-height: 60vh;
  display: grid;
  place-items: center;
}

@media (max-width: 560px) {
  .site-shell {
    width: min(100% - 24px, 820px);
    padding-block: 22px 48px;
  }

  .site-header {
    display: grid;
    gap: 16px;
    margin-bottom: 24px;
  }

  .legal-document,
  .document-index {
    padding: 20px;
  }

  .document-meta {
    display: grid;
    gap: 6px;
  }
}
`;

await writeFile(path.join(ROOT, 'index.html'), renderRootIndex(), 'utf8');
await writeFile(path.join(ROOT, 'styles.css'), styles, 'utf8');
await writeFile(path.join(ROOT, '.nojekyll'), '', 'utf8');

for (const language of ['ja', 'en']) {
  const directory = language === 'ja' ? 'jp' : 'en';
  await mkdir(path.join(ROOT, directory), { recursive: true });
  await writeFile(
    path.join(ROOT, directory, 'index.html'),
    renderLanguageIndex(language),
    'utf8',
  );

  for (const [type, slug] of TYPES) {
    const documentDirectory = path.join(ROOT, directory, slug);
    await mkdir(documentDirectory, { recursive: true });
    await writeFile(
      path.join(documentDirectory, 'index.html'),
      renderDocumentPage(language, type, slug),
      'utf8',
    );
  }
}

for (const [, slug] of TYPES) {
  const legacyDirectory = path.join(ROOT, slug);
  await mkdir(legacyDirectory, { recursive: true });
  await writeFile(
    path.join(legacyDirectory, 'index.html'),
    renderLegacyRedirect(slug),
    'utf8',
  );
}

console.log('Generated Kakemiru legal pages.');

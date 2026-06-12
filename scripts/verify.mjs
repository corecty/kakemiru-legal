import { access, readFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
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

function decodeHtml(value) {
  return value
    .replaceAll('&quot;', '"')
    .replaceAll('&gt;', '>')
    .replaceAll('&lt;', '<')
    .replaceAll('&amp;', '&');
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function readPage(relativePath) {
  return readFile(path.join(ROOT, relativePath, 'index.html'), 'utf8');
}

const expectedPages = [
  '',
  'jp',
  'en',
  ...TYPES.flatMap(([, slug]) => [`jp/${slug}`, `en/${slug}`, slug]),
];

for (const page of expectedPages) {
  await access(path.join(ROOT, page, 'index.html'));
}

for (const language of ['ja', 'en']) {
  const directory = language === 'ja' ? 'jp' : 'en';
  for (const [type, slug] of TYPES) {
    const document = data.documents[language][type];
    const html = await readPage(`${directory}/${slug}`);
    const bodyMatch = html.match(/<pre class="document-body">([\s\S]*?)<\/pre>/);

    assert(html.includes(`<html lang="${language}">`), `${directory}/${slug}: wrong lang`);
    assert(bodyMatch, `${directory}/${slug}: document body is missing`);
    assert(
      decodeHtml(bodyMatch[1]) === document.body,
      `${directory}/${slug}: body differs from source data`,
    );
    assert(
      html.includes(`<h1>${document.title}</h1>`),
      `${directory}/${slug}: title differs from source data`,
    );
    assert(html.includes(document.version), `${directory}/${slug}: version is missing`);
    assert(
      html.includes(document.effectiveDate),
      `${directory}/${slug}: effective date is missing`,
    );
    assert(
      html.includes(`hreflang="ja"`) && html.includes(`hreflang="en"`),
      `${directory}/${slug}: hreflang links are missing`,
    );

    if (language === 'en') {
      assert(
        !/[ぁ-んァ-ヶ一-龠々ー]/u.test(`${document.title}\n${document.body}`),
        `${directory}/${slug}: English document contains Japanese characters`,
      );
    }
  }
}

for (const language of ['ja', 'en']) {
  for (const type of TYPES.map(([documentType]) => documentType)) {
    const ja = data.documents.ja[type];
    const en = data.documents.en[type];
    assert(ja.type === en.type, `${type}: type differs between languages`);
    assert(ja.version === en.version, `${type}: version differs between languages`);
    assert(
      ja.effectiveDate === en.effectiveDate,
      `${type}: effective date differs between languages`,
    );
    assert(
      ja.reviewStatus === en.reviewStatus,
      `${type}: review status differs between languages`,
    );
    assert(ja.version === '2026-05-18', `${type}: unexpected version`);
    assert(ja.effectiveDate === '2026-05-18', `${type}: unexpected effective date`);
  }
}

const htmlFiles = await Promise.all(
  expectedPages.map(async (page) => ({
    page,
    html: await readPage(page),
  })),
);

for (const { page, html } of htmlFiles) {
  const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
  const currentDirectory = path.posix.join('/', page);
  for (const href of hrefs) {
    if (/^(https?:|mailto:|#)/.test(href) || href.endsWith('styles.css')) continue;
    const resolved = path.posix.normalize(path.posix.join(currentDirectory, href));
    const repositoryPath = resolved.startsWith(SITE_BASE)
      ? resolved.slice(SITE_BASE.length)
      : resolved.replace(/^\/+/, '');
    const target = path.join(ROOT, repositoryPath);
    const targetFile = href.endsWith('/') ? path.join(target, 'index.html') : target;
    await access(targetFile);
  }
}

console.log(
  `Verified ${expectedPages.length} pages, 10 localized documents, 5 legacy URLs, metadata, source text, and internal links.`,
);

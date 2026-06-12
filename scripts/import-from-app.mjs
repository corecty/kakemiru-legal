import { createRequire } from 'node:module';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

const DOCUMENT_TYPES = [
  'terms',
  'privacy',
  'community',
  'ai_disclaimer',
  'commercial_disclosure',
];

const args = process.argv.slice(2);
const checkOnly = args[0] === '--check';
const appRootArgument = checkOnly ? args[1] : args[0];
const appRoot = path.resolve(appRootArgument ?? '../kakemiru_app');
const legalRepoRoot = path.resolve(import.meta.dirname, '..');
const outputPath = path.join(legalRepoRoot, 'data', 'legal-documents.json');
const sourceDirectory = path.join(appRoot, 'packages/shared/src/constants');
const sourceFiles = {
  ja: path.join(sourceDirectory, 'legal-documents.ts'),
  en: path.join(sourceDirectory, 'legal-documents.en.ts'),
};

async function loadDocumentsFromTypeScript() {
  const requireFromApp = createRequire(path.join(appRoot, 'package.json'));
  const typescript = requireFromApp('typescript');
  const temporaryDirectory = await mkdtemp(path.join(tmpdir(), 'kakemiru-legal-'));

  try {
    for (const [language, sourcePath] of Object.entries(sourceFiles)) {
      const source = await readFile(sourcePath, 'utf8');
      const compiled = typescript.transpileModule(source, {
        compilerOptions: {
          module: typescript.ModuleKind.CommonJS,
          target: typescript.ScriptTarget.ES2020,
          esModuleInterop: true,
        },
        fileName: path.basename(sourcePath),
      }).outputText;
      const outputName = language === 'ja' ? 'legal-documents.js' : 'legal-documents.en.js';
      await writeFile(path.join(temporaryDirectory, outputName), compiled, 'utf8');
    }

    const entryUrl = pathToFileURL(path.join(temporaryDirectory, 'legal-documents.js'));
    const loaded = requireFromApp(entryUrl.pathname);
    return {
      ja: loaded.LEGAL_DOCUMENTS,
      en: loaded.ENGLISH_LEGAL_DOCUMENTS,
    };
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
}

function normalizeDocuments(documents) {
  const normalized = {
    source: {
      ja: 'kakemiru_app/packages/shared/src/constants/legal-documents.ts',
      en: 'kakemiru_app/packages/shared/src/constants/legal-documents.en.ts',
    },
    documents: {
      ja: {},
      en: {},
    },
  };

  for (const language of ['ja', 'en']) {
    for (const type of DOCUMENT_TYPES) {
      const document = documents[language]?.[type];
      if (!document) {
        throw new Error(`Missing ${language} legal document: ${type}`);
      }
      normalized.documents[language][type] = {
        type: document.type,
        title: document.title,
        version: document.version,
        effectiveDate: document.effectiveDate,
        reviewStatus: document.reviewStatus,
        body: document.body,
      };
    }
  }

  return normalized;
}

const imported = normalizeDocuments(await loadDocumentsFromTypeScript());
const serialized = `${JSON.stringify(imported, null, 2)}\n`;

if (checkOnly) {
  const current = await readFile(outputPath, 'utf8');
  if (current !== serialized) {
    throw new Error(
      'data/legal-documents.json differs from the Kakemiru app legal document sources.',
    );
  }
  console.log('Legal document data matches the Kakemiru app sources.');
} else {
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, serialized, 'utf8');
  console.log(`Updated ${path.relative(legalRepoRoot, outputPath)} from ${appRoot}.`);
}

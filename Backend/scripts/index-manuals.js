require('dotenv').config();

const fs = require('fs/promises');
const path = require('path');
const { PDFParse } = require('pdf-parse');
const { createEmbeddings } = require('../knowledge');

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || 'embeddinggemma';
const MANUALS_DIR = path.resolve(
  process.argv[2] || process.env.MANUALS_DIR || path.join(__dirname, '..', 'manuals')
);
const INDEX_PATH = process.env.MANUAL_INDEX_PATH ||
  path.join(__dirname, '..', 'data', 'manual-index.json');

const MAX_CHUNK_LENGTH = 1200;
const CHUNK_OVERLAP = 180;
const EMBEDDING_BATCH_SIZE = 16;

async function listPdfs(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await listPdfs(fullPath));
    } else if (entry.isFile() && path.extname(entry.name).toLowerCase() === '.pdf') {
      files.push(fullPath);
    }
  }

  return files.sort((a, b) => a.localeCompare(b));
}

function splitText(text) {
  const normalized = text
    .replace(/\u0000/g, ' ')
    .replace(/[\t ]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!normalized) return [];
  if (normalized.length <= MAX_CHUNK_LENGTH) return [normalized];

  const chunks = [];
  let start = 0;
  while (start < normalized.length) {
    let end = Math.min(start + MAX_CHUNK_LENGTH, normalized.length);
    if (end < normalized.length) {
      const breakAt = Math.max(
        normalized.lastIndexOf('\n', end),
        normalized.lastIndexOf(' ', end)
      );
      if (breakAt > start + MAX_CHUNK_LENGTH * 0.65) end = breakAt;
    }

    const chunk = normalized.slice(start, end).trim();
    if (chunk.length >= 40) chunks.push(chunk);
    if (end >= normalized.length) break;
    start = Math.max(start + 1, end - CHUNK_OVERLAP);
  }

  return chunks;
}

async function extractPdfPages(filePath) {
  const parser = new PDFParse({ data: await fs.readFile(filePath) });
  try {
    const result = await parser.getText();
    return result.pages.map(page => ({ page: page.num, text: page.text || '' }));
  } finally {
    await parser.destroy();
  }
}

async function main() {
  const pdfs = await listPdfs(MANUALS_DIR);
  if (pdfs.length === 0) {
    throw new Error(`Tidak ada PDF ditemukan di: ${MANUALS_DIR}`);
  }

  console.log(`Menemukan ${pdfs.length} PDF di ${MANUALS_DIR}`);
  const chunks = [];

  for (const filePath of pdfs) {
    const relativeName = path.relative(MANUALS_DIR, filePath);
    const pages = await extractPdfPages(filePath);
    let fileChunks = 0;

    for (const page of pages) {
      for (const text of splitText(page.text)) {
        chunks.push({ source: path.basename(filePath), page: page.page, text });
        fileChunks++;
      }
    }

    console.log(`- ${relativeName}: ${pages.length} halaman, ${fileChunks} potongan teks`);
  }

  const indexChunks = [];
  for (let start = 0; start < chunks.length; start += EMBEDDING_BATCH_SIZE) {
    const batch = chunks.slice(start, start + EMBEDDING_BATCH_SIZE);
    const vectors = await createEmbeddings(
      batch.map(chunk => chunk.text),
      EMBEDDING_MODEL,
      OLLAMA_URL
    );

    batch.forEach((chunk, offset) => {
      indexChunks.push({ ...chunk, embedding: vectors[offset] });
    });

    const complete = Math.min(start + batch.length, chunks.length);
    process.stdout.write(`Embedding: ${complete}/${chunks.length}\r`);
  }

  await fs.mkdir(path.dirname(INDEX_PATH), { recursive: true });
  const temporaryPath = `${INDEX_PATH}.tmp`;
  await fs.writeFile(temporaryPath, JSON.stringify({
    version: 1,
    created_at: new Date().toISOString(),
    embedding_model: EMBEDDING_MODEL,
    documents: pdfs.map(filePath => path.basename(filePath)),
    chunks: indexChunks
  }));
  await fs.rename(temporaryPath, INDEX_PATH);

  console.log(`\nIndeks tersimpan: ${INDEX_PATH}`);
  console.log(`Total: ${pdfs.length} PDF, ${indexChunks.length} potongan.`);
}

main().catch(error => {
  console.error(`Gagal membuat indeks: ${error.message}`);
  process.exitCode = 1;
});

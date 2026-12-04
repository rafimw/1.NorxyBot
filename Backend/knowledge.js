const OLLAMA_EMBED_PATH = '/api/embed';

async function createEmbeddings(texts, model, ollamaUrl) {
  const response = await fetch(`${ollamaUrl}${OLLAMA_EMBED_PATH}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, input: texts, truncate: false })
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Ollama gagal membuat embedding.');
  }

  if (!Array.isArray(data.embeddings) || data.embeddings.length !== texts.length) {
    throw new Error('Jumlah embedding dari Ollama tidak sesuai dengan jumlah teks.');
  }

  return data.embeddings;
}

function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  if (!normA || !normB) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function extractMachineModels(text) {
  const models = new Set();
  const pattern = /NX[\s_-]?(\d{4})(?:[_-](\d{4}))?/gi;

  for (const match of text.matchAll(pattern)) {
    models.add(`NX${match[1]}`.toUpperCase());
    if (match[2]) models.add(`NX${match[2]}`.toUpperCase());
  }

  return [...models];
}

function isMachineOverviewQuestion(text) {
  return /\b(jenis|tipe|kategori|fungsi|gambaran umum|overview)\b/i.test(text) ||
    /\bapa\s+(?:itu|yang kamu ketahui)\b/i.test(text);
}

function summarizeMachineTypeFromManual(model, chunks) {
  const manualText = chunks.map(chunk => chunk.text).join('\n').toLowerCase();
  const hasCurrencyEvidence = /mata uang|currency|uang kertas|bank\s?notes?/.test(manualText);
  const hasCountingEvidence = /denominasi|counting|hopper|uang double/.test(manualText);

  if (!hasCurrencyEvidence || !hasCountingEvidence) return null;

  return `Dari isi manual, ${model} tampaknya merupakan mesin penghitung dan pemeriksa uang kertas. Petunjuk yang dijelaskan mencakup pengenalan denominasi, pemeriksaan ukuran mata uang, serta deteksi uang mencurigakan. Manual yang tersedia berfokus pada pemeliharaan dan troubleshooting; spesifikasi umum seperti kecepatan atau kapasitas tidak dijelaskan di sana.`;
}

module.exports = {
  createEmbeddings,
  cosineSimilarity,
  extractMachineModels,
  isMachineOverviewQuestion,
  summarizeMachineTypeFromManual
};

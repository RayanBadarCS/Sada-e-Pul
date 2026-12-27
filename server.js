import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 3000);

function cleanText(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
}

async function translateWithOpenAI(text) {
  if (!process.env.OPENAI_API_KEY) return null;
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      temperature: 0.2,
      messages: [
        { role: 'system', content: 'You are a careful Pashto-to-Urdu interpreter. Translate only the user text into fluent, natural Urdu. Preserve names, numbers, and meaning. Return only the Urdu translation, with no explanation.' },
        { role: 'user', content: text }
      ]
    })
  });
  if (!response.ok) throw new Error(`OpenAI translation failed (${response.status})`);
  const data = await response.json();
  return cleanText(data.choices?.[0]?.message?.content);
}

async function translateWithLibreTranslate(text) {
  const endpoint = process.env.LIBRETRANSLATE_URL || 'https://libretranslate.com/translate';
  const payload = { q: text, source: 'ps', target: 'ur', format: 'text' };
  if (process.env.LIBRETRANSLATE_API_KEY) payload.api_key = process.env.LIBRETRANSLATE_API_KEY;
  const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  if (!response.ok) throw new Error(`LibreTranslate failed (${response.status})`);
  const data = await response.json();
  return cleanText(data.translatedText);
}

async function translateRequest(req, res) {
  let body = '';
  for await (const chunk of req) body += chunk;
  const text = cleanText(JSON.parse(body || '{}').text);
  if (!text) return sendJson(res, 400, { error: 'No Pashto text was provided.' });
  try {
    const translatedText = (await translateWithOpenAI(text)) || (await translateWithLibreTranslate(text));
    if (!translatedText) throw new Error('The translation service returned no text.');
    sendJson(res, 200, { translatedText });
  } catch (error) {
    console.error(error);
    sendJson(res, 502, { error: 'Translation service is unavailable. Add an API key or try again.' });
  }
}

function sendJson(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(value));
}

const mimeTypes = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const server = http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/api/translate') return translateRequest(req, res);
  const requested = req.url === '/' ? '/index.html' : req.url;
  const filePath = path.resolve(__dirname, 'public', `.${requested}`);
  if (!filePath.startsWith(path.resolve(__dirname, 'public'))) return res.writeHead(403).end();
  try {
    const content = await fs.readFile(filePath);
    res.writeHead(200, { 'Content-Type': mimeTypes[path.extname(filePath)] || 'application/octet-stream' });
    res.end(content);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

server.listen(port, () => console.log(`Pashto  Urdu translator running at http://localhost:${port}`));


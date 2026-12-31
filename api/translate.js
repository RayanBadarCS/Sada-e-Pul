const MAX_TEXT_LENGTH = 1200;
const REQUEST_TIMEOUT_MS = 15000;

function cleanText(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
}

function timeoutSignal() {
  return typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(REQUEST_TIMEOUT_MS) : undefined;
}

async function translateWithOpenAI(text) {
  if (!process.env.OPENAI_API_KEY) return null;
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    signal: timeoutSignal(),
    headers: {
      Authorization: 'Bearer ' + process.env.OPENAI_API_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      temperature: 0.2,
      messages: [
        { role: 'system', content: 'You are a careful Pashto-to-Urdu interpreter. Translate only the user text into fluent, natural Urdu. Preserve names, numbers, and meaning. Return only the Urdu translation, with no explanation.' },
        { role: 'user', content: text }
      ]
    })
  });
  if (!response.ok) throw new Error('OpenAI returned ' + response.status);
  const data = await response.json();
  const translatedText = cleanText(data.choices?.[0]?.message?.content);
  return translatedText ? { translatedText, provider: 'OpenAI' } : null;
}

async function translateWithLibreTranslate(text) {
  const endpoint = process.env.LIBRETRANSLATE_URL || 'https://libretranslate.com/translate';
  const payload = { q: text, source: 'ps', target: 'ur', format: 'text' };
  if (process.env.LIBRETRANSLATE_API_KEY) payload.api_key = process.env.LIBRETRANSLATE_API_KEY;
  const response = await fetch(endpoint, {
    method: 'POST',
    signal: timeoutSignal(),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) throw new Error('LibreTranslate returned ' + response.status);
  const data = await response.json();
  const translatedText = cleanText(data.translatedText);
  return translatedText ? { translatedText, provider: 'LibreTranslate' } : null;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  const text = cleanText(req.body?.text);
  if (!text) return res.status(400).json({ error: 'No Pashto text was provided.' });
  if (text.length > MAX_TEXT_LENGTH) return res.status(413).json({ error: 'Please keep each sentence under 1,200 characters.' });

  try {
    let result = null;
    try { result = await translateWithOpenAI(text); } catch (_) { result = null; }
    if (!result) result = await translateWithLibreTranslate(text);
    if (!result) throw new Error('No translation was returned.');
    return res.status(200).json({ translatedText: result.translatedText, provider: result.provider });
  } catch (_) {
    return res.status(502).json({ error: 'Translation service is unavailable. Please try again.' });
  }
}

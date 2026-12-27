function cleanText(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
}

async function translateWithOpenAI(text) {
  if (!process.env.OPENAI_API_KEY) return null;
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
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
  if (!response.ok) throw new Error(`OpenAI translation failed (${response.status})`);
  const data = await response.json();
  return cleanText(data.choices?.[0]?.message?.content);
}

async function translateWithLibreTranslate(text) {
  const endpoint = process.env.LIBRETRANSLATE_URL || 'https://libretranslate.com/translate';
  const payload = { q: text, source: 'ps', target: 'ur', format: 'text' };
  if (process.env.LIBRETRANSLATE_API_KEY) payload.api_key = process.env.LIBRETRANSLATE_API_KEY;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) throw new Error(`LibreTranslate failed (${response.status})`);
  const data = await response.json();
  return cleanText(data.translatedText);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  const text = cleanText(req.body?.text);
  if (!text) return res.status(400).json({ error: 'No Pashto text was provided.' });
  try {
    const translatedText = (await translateWithOpenAI(text)) || (await translateWithLibreTranslate(text));
    if (!translatedText) throw new Error('The translation service returned no text.');
    return res.status(200).json({ translatedText });
  } catch (error) {
    console.error(error);
    return res.status(502).json({ error: 'Translation service is unavailable. Configure an API key or try again.' });
  }
}

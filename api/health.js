export default function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Method not allowed.' });
  return res.status(200).json({
    ok: true,
    service: 'sada-e-pul',
    provider: process.env.OPENAI_API_KEY ? 'OpenAI with LibreTranslate fallback' : 'LibreTranslate',
    checkedAt: new Date().toISOString()
  });
}

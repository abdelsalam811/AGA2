/*
 * STAT 341 Study Lab — AI Tutor serverless function
 * ---------------------------------------------------
 * This runs on Netlify, NOT in the browser. It holds your Anthropic
 * API key server-side so it is never exposed to students.
 *
 * The Study Lab page calls  /.netlify/functions/tutor  automatically.
 *
 * SETUP (one time):
 *   1. Put this file at:  netlify/functions/tutor.js
 *   2. In Netlify -> Site settings -> Environment variables, add:
 *         ANTHROPIC_API_KEY = sk-ant-...   (your key)
 *   3. Redeploy the site.
 *
 * No npm packages are needed — Netlify's Node 18+ runtime has fetch built in.
 */

exports.handler = async (event) => {
  // Only accept POST requests
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: { message: 'Method not allowed' } }) };
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 500,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ error: { message: 'ANTHROPIC_API_KEY is not set in the Netlify environment variables.' } })
    };
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch (e) {
    return { statusCode: 400, body: JSON.stringify({ error: { message: 'Invalid JSON in request body.' } }) };
  }

  // Build the request for the Anthropic Messages API.
  // max_tokens is set high here so the deployed tutor can give long, detailed answers.
  const payload = {
    model: body.model || 'claude-sonnet-4-20250514',
    max_tokens: 4096,
    system: body.system || '',
    messages: Array.isArray(body.messages) ? body.messages : []
  };

  try {
    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify(payload)
    });

    const text = await upstream.text();
    return {
      statusCode: upstream.status,
      headers: { 'content-type': 'application/json' },
      body: text
    };
  } catch (e) {
    return {
      statusCode: 502,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ error: { message: 'Could not reach the Anthropic API: ' + e.message } })
    };
  }
};

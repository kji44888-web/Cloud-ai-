# Cloud AI — Tata WhatsApp Assistant

Cloud AI is an early MVP for a creator and small-business assistant. The first implemented flow is a WhatsApp webhook named **Tata**: it receives a text message, asks an AI model for a response, and replies on WhatsApp.

## What Tata can help create

- Long YouTube video scripts, including hooks, sections, narration, and calls to action
- Reels/Shorts scripts and social captions
- Video editing plans with shot suggestions, B-roll, on-screen text, transitions, and sound cues
- Comment reply drafts and digital-product outlines
- Website, app, and business ideas

Tata does **not** edit or upload videos, publish posts, reply to social comments, or sell products automatically yet. Those actions need separate video tools, platform integrations, account authorization, and publishing workflows. The current WhatsApp MVP only replies to incoming text messages.

## Run locally

Requires Node.js and a Meta WhatsApp Business Cloud API app/number, an AI API key, and a public HTTPS URL for the webhook (for local development, use a secure tunnel).

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and fill in the values.
3. Run `npm run dev`.
4. In Meta's WhatsApp webhook settings, use `https://YOUR_PUBLIC_HOST/api/whatsapp` and the same verify token configured below. Subscribe to the `messages` webhook field.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Keep secrets private. Never commit `.env.local` or API tokens.

## Next steps

1. Deploy the webhook to a public HTTPS host and connect a WhatsApp Business number.
2. Add authenticated YouTube/Meta publishing integrations and explicit user approval before uploads.
3. Add video rendering/editing tools, a content calendar, storage, and a business dashboard.

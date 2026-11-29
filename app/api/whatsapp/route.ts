import { NextRequest, NextResponse } from 'next/server';

const GRAPH_API_VERSION = process.env.META_GRAPH_API_VERSION;

function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Meta calls this endpoint to verify the WhatsApp webhook subscription. */
export async function GET(request: NextRequest) {
  const mode = request.nextUrl.searchParams.get('hub.mode');
  const token = request.nextUrl.searchParams.get('hub.verify_token');
  const challenge = request.nextUrl.searchParams.get('hub.challenge');

  if (
    mode === 'subscribe' &&
    token &&
    token === process.env.WHATSAPP_VERIFY_TOKEN &&
    challenge
  ) {
    return new Response(challenge, { status: 200 });
  }

  return jsonError('Webhook verification failed.', 403);
}

/** Receives WhatsApp messages, generates an AI response, and sends it back. */
export async function POST(request: NextRequest) {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const aiKey = process.env.OPENAI_API_KEY;

  if (!accessToken || !phoneNumberId || !GRAPH_API_VERSION || !aiKey) {
    return jsonError('WhatsApp and AI environment variables are not configured.', 500);
  }

  let payload: any;
  try {
    payload = await request.json();
  } catch {
    return jsonError('Invalid JSON payload.');
  }

  // Acknowledge Meta's webhook quickly; ignore delivery/read status notifications.
  const messages = (payload.entry ?? [])
    .flatMap((entry: any) => entry.changes ?? [])
    .flatMap((change: any) => change.value?.messages ?? []);

  for (const message of messages) {
    if (message.type !== 'text' || !message.from || !message.text?.body) continue;

    try {
      const answer = await createAssistantReply(message.text.body);
      await sendWhatsAppText(message.from, answer);
    } catch (error) {
      console.error('WhatsApp reply failed:', error);
      // Do not return an error to Meta: it may retry and duplicate a user reply.
    }
  }

  return NextResponse.json({ received: true });
}

async function createAssistantReply(userMessage: string): Promise<string> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            'You are Tata, a helpful Hindi/Urdu/English creator-business assistant. Reply in the language the user uses. Help create long-form YouTube video scripts with hooks, sections, narration, and calls to action; short-form scripts; shot-by-shot editing plans with visuals, B-roll, on-screen text, transitions, and sound cues; captions; comment replies; digital product outlines; and business/website ideas. Ask concise follow-up questions if the topic or audience is unclear. Never claim that a video was edited, published, uploaded, or a product was sold unless a connected tool confirms it. For publishing, explain that the relevant platform account and official API authorization must be connected first.',
        },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    throw new Error(`AI request failed (${response.status}).`);
  }

  const result = await response.json();
  const text = result.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('AI returned an empty response.');
  return text.slice(0, 4000);
}

async function sendWhatsAppText(to: string, body: string) {
  const response = await fetch(
    `https://graph.facebook.com/${GRAPH_API_VERSION}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'text',
        text: { body },
      }),
    },
  );

  if (!response.ok) {
    throw new Error(`WhatsApp send failed (${response.status}).`);
  }
}

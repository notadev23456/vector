import { getCredentials } from '../config';

export type Message = {
  role: 'user' | 'assistant';
  content: string;
};

export type Model = {
  id: string;
  name: string;
};

const baseURL =
  'https://generativelanguage.googleapis.com/v1beta';

function getGeminiKey() {
  const key = getCredentials()['Google Gemini'];

  if (!key) {
    throw new Error('Connect Google Gemini using /connect.');
  }

  return key;
}

async function request(
  path: string,
  options: RequestInit = {}
) {
  const response = await fetch(baseURL + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': getGeminiKey()
    },
    signal: AbortSignal.timeout(120000)
  });

  if (!response.ok) {
    throw new Error(
      `Gemini API error: HTTP ${response.status}`
    );
  }

  return response.json();
}

export async function listModels(): Promise<Model[]> {
  const models: Model[] = [];
  let pageToken = '';

  do {
    const query = pageToken
      ? '?pageToken=' + encodeURIComponent(pageToken)
      : '';

    const data = await request('/models' + query);

    for (const model of data.models ?? []) {
      if (
        model.supportedGenerationMethods?.includes(
          'generateContent'
        )
      ) {
        models.push({
          id: model.name,
          name: model.displayName || model.name
        });
      }
    }

    pageToken = data.nextPageToken || '';
  } while (pageToken);

  return models;
}

export async function generate(
  model: string,
  messages: Message[],
  mode: string
): Promise<string> {
  const instruction = `
You are Vector, an AI coding assistant.

Current mode: ${mode}.

In Plan mode, explain the implementation plan.
In Build mode, provide complete, usable code.

Be accurate, concise and helpful.
Never claim to have modified files or executed commands
unless a tool actually performed those actions.
Respond in the user's language.
`;

  const data = await request(
    '/' + model + ':generateContent',
    {
      method: 'POST',
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: instruction }]
        },
        contents: messages.map(message => ({
          role: message.role === 'assistant'
            ? 'model'
            : 'user',
          parts: [{ text: message.content }]
        }))
      })
    }
  );

  const text = data.candidates?.[0]?.content?.parts
    ?.filter((part: any) => !part.thought)
    ?.map((part: any) => part.text || '')
    ?.join('');

  if (!text) {
    throw new Error('Gemini returned no text.');
  }

  return text;
}

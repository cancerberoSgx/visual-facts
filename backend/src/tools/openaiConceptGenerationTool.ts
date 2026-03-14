export interface GeneratedConcept {
  name: string;
  description: string;
}

/**
 * Tool: openai-concept-generation-tool-1
 *
 * Sends a user prompt to OpenAI and returns a structured list of concepts.
 * The model is instructed to reply with {"items": [{name, description}, ...]}
 */
export async function openaiConceptGenerationTool(
  apiKey: string,
  prompt: string,
): Promise<GeneratedConcept[]> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'You are a knowledge-base assistant. Reply ONLY with a JSON object ' +
            'containing a single key "items" whose value is an array of objects. ' +
            'Each object must have exactly two string fields: "name" and "description". ' +
            'Example: {"items":[{"name":"Concept A","description":"What it is"}]}',
        },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const msg = (body as { error?: { message?: string } }).error?.message ?? 'OpenAI request failed';
    throw new Error(msg);
  }

  const data = await response.json() as {
    choices: Array<{ message: { content: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error('Empty response from OpenAI');

  const parsed = JSON.parse(content) as { items?: unknown };
  if (!Array.isArray(parsed.items)) throw new Error('Unexpected response format from OpenAI');

  return (parsed.items as Array<Record<string, unknown>>).map((item) => ({
    name: String(item.name ?? '').trim(),
    description: String(item.description ?? '').trim(),
  })).filter((item) => item.name.length > 0);
}

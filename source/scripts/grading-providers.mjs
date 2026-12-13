import { gradingProviders } from '../src/data/csc179Providers.ts'
import { feedbackSchema, graderInstructions, submission } from '../src/lib/csc179Rubric.ts'

export function graderSettings(id, env, readHomeFile) {
  const provider = gradingProviders.find(p => p.id === id)
  if (!provider) throw new Error('Choose npm run dev:openai, dev:claude or dev:gemini.')
  const shellKey = env[provider.keyVar]?.trim()
  const file = shellKey ? {} : readHomeFile()
  const key = shellKey || file[provider.keyVar]?.trim()
  if (!key) throw new Error(`Set ${provider.keyVar} in your home folder’s .env.csc179.local or your shell, then run npm run dev:${id} again.`)
  return { ...provider, key, model: env[provider.modelVar]?.trim() || file[provider.modelVar]?.trim() || provider.defaultModel }
}

// The launch command selects one fixed destination and the corresponding credential.
export function rubricRequest({ id, key, model }, question, answer) {
  const input = submission(question, answer)
  const schema = feedbackSchema(question)
  switch (id) {
    case 'openai': return {
      url: 'https://api.openai.com/v1/responses', headers: { Authorization: `Bearer ${key}` },
      payload: { model, store: false, max_output_tokens: 1200, instructions: graderInstructions, input, text: { format: { type: 'json_schema', name: 'rubric_feedback', strict: true, schema } } },
      output: data => data.status === 'completed' && data.output?.find(m => m.type === 'message' && m.role === 'assistant')?.content?.find(p => p.type === 'output_text')?.text,
    }
    case 'claude': {
      // Claude does not accept arbitrary array length bounds. readFeedback still checks the exact count.
      delete schema.properties.checks.minItems
      delete schema.properties.checks.maxItems
      return {
        url: 'https://api.anthropic.com/v1/messages', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
        payload: { model, max_tokens: 1200, system: graderInstructions, messages: [{ role: 'user', content: input }], output_config: { format: { type: 'json_schema', schema } } },
        output: data => data.stop_reason === 'end_turn' && data.content?.find(p => p.type === 'text')?.text,
      }
    }
    case 'gemini': return {
      url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, headers: { 'x-goog-api-key': key },
      payload: {
        systemInstruction: { parts: [{ text: graderInstructions }] }, contents: [{ role: 'user', parts: [{ text: input }] }],
        generationConfig: { maxOutputTokens: 3072, responseMimeType: 'application/json', responseJsonSchema: schema },
      },
      output: data => data.candidates?.[0]?.finishReason === 'STOP' && data.candidates[0].content?.parts?.filter(p => !p.thought).map(p => p.text).join(''),
    }
    default: throw new Error('Unsupported grading provider.')
  }
}

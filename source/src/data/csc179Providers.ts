// Public setup information only. Personal credentials are read by the local server.
export const gradingProviders = [
  { id: 'openai', label: 'OpenAI', keyVar: 'OPENAI_API_KEY', modelVar: 'OPENAI_MODEL', defaultModel: 'gpt-5.4-mini', keysUrl: 'https://platform.openai.com/api-keys' },
  { id: 'claude', label: 'Anthropic Claude', keyVar: 'ANTHROPIC_API_KEY', modelVar: 'ANTHROPIC_MODEL', defaultModel: 'claude-haiku-4-5', keysUrl: 'https://platform.claude.com/settings/keys' },
  { id: 'gemini', label: 'Google Gemini', keyVar: 'GEMINI_API_KEY', modelVar: 'GEMINI_MODEL', defaultModel: 'gemini-3.6-flash', keysUrl: 'https://aistudio.google.com/apikey' },
] as const

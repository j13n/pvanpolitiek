import { createOpenAI } from '@ai-sdk/openai'

export const openaiClient = createOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export const MODEL: 'gpt-4.1' | 'gpt-4.1-mini' = 'gpt-4.1-mini'

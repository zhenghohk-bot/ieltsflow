import { NextResponse } from 'next/server'
import OpenAI from 'openai'

const BASE_URL = 'https://dashscope.aliyuncs.com/compatible-mode/v1'

export async function GET() {
  const apiKey = process.env.DASHSCOPE_API_KEY
  console.log('[test-ai] API key present:', !!apiKey)
  console.log('[test-ai] API key prefix:', apiKey?.slice(0, 8))
  console.log('[test-ai] baseURL:', BASE_URL)

  const client = new OpenAI({
    apiKey,
    baseURL: BASE_URL,
    timeout: 30000,
  })

  try {
    console.log('[test-ai] Calling qwen-plus...')
    const start = Date.now()
    const res = await client.chat.completions.create({
      model: 'qwen-plus',
      messages: [{ role: 'user', content: '你好，请回复"连接成功"四个字。' }],
    })
    const elapsed = Date.now() - start
    const content = res.choices[0].message.content
    console.log('[test-ai] Success in', elapsed, 'ms:', content)
    return NextResponse.json({ ok: true, model: 'qwen-plus', content, elapsed_ms: elapsed })
  } catch (e: unknown) {
    const err = e as { message?: string; status?: number; code?: string }
    console.error('[test-ai] Failed:', err.message, 'status:', err.status, 'code:', err.code)
    return NextResponse.json({
      ok: false,
      error: err.message,
      status: err.status,
      code: err.code,
    }, { status: 500 })
  }
}

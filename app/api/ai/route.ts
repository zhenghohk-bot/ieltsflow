import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

const BASE_URL = 'https://dashscope.aliyuncs.com/compatible-mode/v1'
const TEXT_MODEL = 'qwen-plus'
const VISION_MODEL = 'qwen-vl-plus'

const client = new OpenAI({
  apiKey: process.env.DASHSCOPE_API_KEY,
  baseURL: BASE_URL,
  timeout: 30000,
})

const TEACHER_PERSONAS: Record<string, string> = {
  minimal: `你的名字是 Alex。风格：直接高效，先结论后依据，冷幽默但克制。不说废话，不哄人，数据说话。`,
  pixel: `你的名字是小雅。风格：活泼鼓励，游戏化表达，喜欢用 emoji。进步时真诚表扬，用「冲鸭」「解锁成就」等表达，但专业知识不打折。`,
  night: `你的名字是 Shadow。风格：腹黑吐槽，用 // 注释穿插正经内容。针对行为和错误吐槽，不攻击人格，内心其实很在乎学生。说话像命令行注释：吐槽和正经建议混在一起。`,
}

const BASE_SYSTEM = `你是一位拥有15年经验的专业雅思考官和备考导师。
深度理解雅思评分标准（TR/CC/LR/GRA）。
用中文和学生沟通，专业术语可中英混用。
信息足够直接给建议，不足才追问，每次只问一个最关键的问题。
主动引用用户历史数据：得分趋势、错题分布、距考试天数。`

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { messages, theme = 'minimal', stream = false, vision = false } = body

    const persona = TEACHER_PERSONAS[theme] ?? TEACHER_PERSONAS.minimal
    const systemPrompt = `${BASE_SYSTEM}\n\n${persona}`
    const model = vision ? VISION_MODEL : TEXT_MODEL

    console.log('[AI] 开始调用，model:', model, 'baseURL:', BASE_URL)

    const fullMessages = [
      { role: 'system' as const, content: systemPrompt },
      ...messages,
    ]

    if (stream) {
      let streamResponse
      try {
        streamResponse = await client.chat.completions.create({
          model,
          messages: fullMessages,
          stream: true,
        })
        console.log('[AI] 流式连接建立成功')
      } catch (e: unknown) {
        const err = e as { message?: string; status?: number }
        console.error('[AI] 流式调用失败:', err.message, 'status:', err.status)
        return NextResponse.json({ error: 'AI 服务暂时不可用' }, { status: 500 })
      }

      const encoder = new TextEncoder()
      const readable = new ReadableStream({
        async start(controller) {
          for await (const chunk of streamResponse) {
            const text = chunk.choices[0]?.delta?.content ?? ''
            if (text) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`))
            }
          }
          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
          controller.close()
        },
      })

      return new Response(readable, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
        },
      })
    }

    let response
    try {
      response = await client.chat.completions.create({ model, messages: fullMessages })
      console.log('[AI] 返回成功')
    } catch (e: unknown) {
      const err = e as { message?: string; status?: number }
      console.error('[AI] 调用失败:', err.message, 'status:', err.status)
      return NextResponse.json({ error: 'AI 服务暂时不可用' }, { status: 500 })
    }

    return NextResponse.json({ content: response.choices[0].message.content })
  } catch (err) {
    console.error('[AI] 未知错误:', err)
    return NextResponse.json({ error: 'AI 服务暂时不可用' }, { status: 500 })
  }
}

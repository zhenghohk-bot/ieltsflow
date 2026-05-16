import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import { createClient } from '@/lib/supabase/server'

const client = new OpenAI({
  apiKey: process.env.DASHSCOPE_API_KEY,
  baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
  timeout: 30000,
})

const TEACHER_PERSONAS: Record<string, string> = {
  minimal: `你的名字是 Alex。风格：直接高效，先结论后依据，冷幽默但克制。不说废话，数据说话。`,
  pixel: `你的名字是小雅。风格：活泼鼓励，游戏化表达，喜欢用 emoji。专业知识不打折。`,
  night: `你的名字是 Shadow。风格：腹黑吐槽，用 // 注释穿插正经内容。内心其实很在乎学生。`,
}

const BASE_SYSTEM = `你是一位拥有15年经验的专业雅思考官和备考导师。深度理解雅思评分标准（TR/CC/LR/GRA）。用中文沟通。`

// Map tag labels to structured values
function parseExamDate(tag: string, freeText: string): string | null {
  const today = new Date()
  if (tag === '1个月内') {
    const d = new Date(today); d.setDate(d.getDate() + 30); return d.toISOString().split('T')[0]
  }
  if (tag === '2-3个月') {
    const d = new Date(today); d.setDate(d.getDate() + 75); return d.toISOString().split('T')[0]
  }
  if (tag === '3-6个月') {
    const d = new Date(today); d.setDate(d.getDate() + 135); return d.toISOString().split('T')[0]
  }
  // Try to extract date from freeText
  const match = freeText.match(/(\d{4}[-/]\d{1,2}[-/]\d{1,2})/)
  if (match) return match[1].replace(/\//g, '-')
  return null
}

function parseDailyHours(tag: string): number {
  if (tag === '1小时') return 1
  if (tag === '2小时') return 2
  if (tag === '3小时') return 3
  if (tag === '4小时+') return 4
  return 2
}

export async function POST(req: NextRequest) {
  console.log('[generate-plan] Request received')

  try {
    const body = await req.json()
    const { examDate: examDateTag, targetScore, currentLevel, weakAreas, dailyHours: dailyHoursTag, restDay, freeText, theme = 'minimal' } = body

    console.log('[generate-plan] Input:', { examDateTag, targetScore, currentLevel, weakAreas, dailyHoursTag, restDay, freeText, theme })

    // Auth
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      console.log('[generate-plan] Auth failed:', authError)
      return NextResponse.json({ error: '未登录' }, { status: 401 })
    }
    console.log('[generate-plan] User:', user.id)

    // Parse values
    const examDateStr = parseExamDate(examDateTag, freeText ?? '')
    const dailyHours = parseDailyHours(dailyHoursTag)
    const today = new Date().toISOString().split('T')[0]
    const daysUntilExam = examDateStr
      ? Math.max(7, Math.ceil((new Date(examDateStr).getTime() - new Date(today).getTime()) / 86400000))
      : 14

    console.log('[generate-plan] Parsed:', { examDateStr, dailyHours, daysUntilExam })

    // Build prompt
    const persona = TEACHER_PERSONAS[theme] ?? TEACHER_PERSONAS.minimal
    const systemPrompt = `${BASE_SYSTEM}\n\n${persona}`

    const userPrompt = `请为以下雅思学生生成个性化学习计划。

【学生信息】
- 考试日期：${examDateStr ?? '未设置'}（距今约 ${daysUntilExam} 天）
- 目标分数：${targetScore || '未设置'}
- 当前水平：${currentLevel || '未设置'}
- 薄弱科目：${weakAreas?.length ? weakAreas.join('、') : '未设置'}
- 每日学习时长：${dailyHours} 小时
- 轻松日偏好：${restDay || '未设置'}
- 补充说明：${freeText || '无'}
- 今天日期：${today}

【计划生成规则】
1. 任务量根据每日时长动态匹配：
   - 1小时 → 1-2个轻量任务
   - 2-3小时 → 2-3个中等任务
   - 4小时+ → 4-5个任务，覆盖听力+阅读+写作+词汇
2. 薄弱科目前两周安排更高频率，强项维持练习
3. 写作每周至少2次，无论是否薄弱项
4. 螺旋式递进：同题型不同周重复出现，难度逐渐提升
5. 不在同一天堆叠同类型任务
6. 根据轻松日偏好决定是否插入轻量日
7. 考试前最后3天自动安排为轻量复习日
8. 根据实际天数生成计划，不要固定说"六周计划"

请生成从 ${today} 开始、覆盖全部 ${daysUntilExam} 天的完整计划。

每个任务必须包含以下字段，返回纯 JSON 数组，不要有任何其他文字：
[
  {
    "plan_date": "YYYY-MM-DD",
    "subject": "听力",
    "task_description": "Cambridge 14 Test 1 Section 1-2 精听训练",
    "source": "C14 · T1 · S1-2",
    "duration_minutes": 45,
    "bullets": ["预读题目，预判答案类型", "注意数字、拼写和单复数", "做完对答案，分析错因"]
  },
  ...
]

字段说明：
- subject：科目名（听力/阅读/写作/口语/词汇）
- task_description：简短任务标题（15字以内）
- source：来源标签（如 C14·T1·S1-2 / 剑桥真题 / 模拟题 / 自由练习）
- duration_minutes：建议时长（分钟数，整数）
- bullets：2-3条今日重点要点（数组，每条15字以内）`

    console.log('[generate-plan] Calling AI...')
    console.log('[generate-plan] Calling AI, model: qwen-plus, baseURL: https://dashscope.aliyuncs.com/compatible-mode/v1')
    let response
    try {
      response = await client.chat.completions.create({
        model: 'qwen-plus',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      })
      console.log('[generate-plan] AI 返回成功')
    } catch (e: unknown) {
      const err = e as { message?: string; status?: number; code?: string }
      console.error('[generate-plan] AI 调用失败:', err.message, 'status:', err.status, 'code:', err.code)
      return NextResponse.json({ error: `AI 调用失败: ${err.message}` }, { status: 500 })
    }

    const aiContent = response.choices[0].message.content ?? ''
    console.log('[generate-plan] AI response length:', aiContent.length)
    console.log('[generate-plan] AI response preview:', aiContent.slice(0, 200))

    // Parse JSON
    const jsonMatch = aiContent.match(/\[[\s\S]*\]/)
    if (!jsonMatch) {
      console.error('[generate-plan] No JSON array found in response')
      return NextResponse.json({ error: 'AI 返回格式错误，请重试' }, { status: 500 })
    }

    let plans: {
      plan_date: string
      subject: string
      task_description: string
      source?: string
      duration_minutes?: number
      bullets?: string[]
    }[]
    try {
      plans = JSON.parse(jsonMatch[0])
      console.log('[generate-plan] Parsed plans count:', plans.length)
    } catch (e) {
      console.error('[generate-plan] JSON parse error:', e)
      return NextResponse.json({ error: '计划解析失败，请重试' }, { status: 500 })
    }

    // Insert study_plans — serialize rich fields into task_description as JSON
    const { error: insertError } = await supabase.from('study_plans').insert(
      plans.map(p => ({
        user_id: user.id,
        plan_date: p.plan_date,
        subject: p.subject,
        task_description: JSON.stringify({
          title: p.task_description,
          source: p.source ?? '',
          duration_minutes: p.duration_minutes ?? 30,
          bullets: p.bullets ?? [],
        }),
      }))
    )
    if (insertError) {
      console.error('[generate-plan] Insert error:', insertError)
      return NextResponse.json({ error: '计划保存失败' }, { status: 500 })
    }
    console.log('[generate-plan] Plans inserted successfully')

    // Update user_profiles
    const profileUpdate: Record<string, unknown> = {
      onboarding_completed: true,
      daily_hours: dailyHours,
      weak_areas: weakAreas ?? [],
    }
    if (examDateStr) profileUpdate.exam_date = examDateStr
    if (currentLevel) {
      const levelMap: Record<string, string> = {
        '零基础': 'beginner',
        '四六级水平': 'beginner',
        '考过一次': 'intermediate',
        '有一定基础': 'intermediate',
      }
      profileUpdate.experience_level = levelMap[currentLevel] ?? 'intermediate'
    }

    const { error: profileError } = await supabase
      .from('user_profiles')
      .update(profileUpdate)
      .eq('user_id', user.id)

    if (profileError) {
      console.error('[generate-plan] Profile update error:', profileError)
    } else {
      console.log('[generate-plan] Profile updated successfully')
    }

    console.log('[generate-plan] Done!')
    return NextResponse.json({ success: true, planCount: plans.length })

  } catch (err) {
    console.error('[generate-plan] Unexpected error:', err)
    return NextResponse.json({ error: '服务器错误，请重试' }, { status: 500 })
  }
}

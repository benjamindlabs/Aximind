import { NextRequest, NextResponse } from 'next/server'
import Groq from 'groq-sdk'
import { createClient } from '@/lib/supabase/server'
import { SYSTEM_PROMPT } from '@/lib/ai/prompts'
import { toolDefinitions, toolHandlers as importedToolHandlers } from '@/lib/ai/tools'
import { checkRateLimit } from '@/lib/ratelimit'
import { requiresConfirmation, formatConfirmationMessage } from '@/lib/ai/confirmation'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

const PRIMARY_GROQ_MODEL = process.env.GROQ_MODEL || 'qwen/qwen3.8-27b'
const GROQ_MODEL_CANDIDATES = Array.from(
  new Set([PRIMARY_GROQ_MODEL, 'qwen/qwen3.8-27b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'])
)

function isModelNotFoundError(err: any): boolean {
  const code = err?.error?.error?.code || err?.error?.code || err?.code
  const msg = String(err?.message || '')
  return code === 'model_not_found' || err?.status === 404 || msg.includes('model_not_found') || msg.includes('does not exist')
}

async function createStreamingCompletion(params: {
  messages: Groq.Chat.ChatCompletionMessageParam[]
  tools?: Groq.Chat.ChatCompletionTool[]
  tool_choice?: Groq.Chat.ChatCompletionToolChoiceOption
  max_tokens?: number
}) {
  let lastError: any = null
  for (const model of GROQ_MODEL_CANDIDATES) {
    try {
      return await groq.chat.completions.create({
        ...params,
        model,
        stream: true,
      })
    } catch (err: any) {
      lastError = err
      if (isModelNotFoundError(err)) {
        console.warn(`[AI Chat] Model "${model}" unavailable, trying fallback...`)
        continue
      }
      throw err
    }
  }
  throw lastError || new Error('No working Groq model available')
}

// Tool handlers with snake_case to camelCase support
const toolHandlers: Record<string, (args: any) => Promise<any>> = new Proxy(importedToolHandlers as any, {
  get(target, prop: string) {
    if (prop in target) return target[prop]
    const camelCaseProp = prop.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
    return target[camelCaseProp]
  }
})

const MAX_MESSAGE_LENGTH = 2000

export async function POST(request: NextRequest) {
  try {
    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json({ error: 'GROQ_API_KEY is not configured on the server.' }, { status: 500 })
    }

    // ── Rate limiting (per IP) ──────────────────────────────────────────────
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      '127.0.0.1'

    const rateLimit = await checkRateLimit(ip)
    if (!rateLimit.success) {
      const retryAfterSecs = Math.ceil((rateLimit.reset - Date.now()) / 1000)
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        {
          status: 429,
          headers: {
            'Retry-After': String(retryAfterSecs),
            'X-RateLimit-Limit': String(rateLimit.limit),
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': String(rateLimit.reset),
          },
        }
      )
    }

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { message, conversationId, history, confirmed, confirmedToolCall } = body

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 })
    }

    // ── Message length validation ───────────────────────────────────────────
    if (typeof message !== 'string' || message.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        { error: `Message exceeds maximum length of ${MAX_MESSAGE_LENGTH} characters.` },
        { status: 400 }
      )
    }

    const chatHistory: Groq.Chat.ChatCompletionMessageParam[] = (history || []).map((msg: any) => ({
      role: msg.role === 'assistant' ? 'assistant' : 'user',
      content: msg.content,
    }))

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder()
        function sendData(data: any) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))
        }
        function sendError(msg: string) {
          sendData({ error: msg })
          controller.close()
        }

        try {
          // ── Confirmed tool execution (user clicked "Confirm") ──────────────────
          if (confirmed === true && confirmedToolCall) {
            const { toolCallId, toolName, toolArgs } = confirmedToolCall
            const handler = toolHandlers[toolName]
            let toolResult: any
            if (handler) {
              toolResult = await handler(toolArgs)
            } else {
              toolResult = { error: `Unknown tool: ${toolName}` }
            }

            const confirmedMessages: Groq.Chat.ChatCompletionMessageParam[] = [
              { role: 'system', content: SYSTEM_PROMPT },
              ...chatHistory,
              { role: 'user', content: message },
              {
                role: 'assistant',
                content: null,
                tool_calls: [{
                  id: toolCallId,
                  type: 'function',
                  function: { name: toolName, arguments: JSON.stringify(toolArgs) },
                }],
              } as any,
              {
                role: 'tool',
                tool_call_id: toolCallId,
                content: JSON.stringify(toolResult),
              },
            ]

            const finalResponse = await createStreamingCompletion({
              messages: confirmedMessages,
              max_tokens: 2048,
            })

            let finalReply = ''
            for await (const chunk of finalResponse) {
              const content = chunk.choices[0]?.delta?.content || ''
              if (content) {
                finalReply += content
                sendData({ content })
              }
            }

            if (conversationId) {
              await supabase.from('ai_messages').insert([
                { conversation_id: conversationId, role: 'user', content: message },
                {
                  conversation_id: conversationId, role: 'assistant', content: finalReply,
                  tool_calls: [{ name: toolName, args: toolArgs, result: toolResult }]
                },
              ])
              await supabase
                .from('ai_conversations')
                .update({ updated_at: new Date().toISOString() })
                .eq('id', conversationId)
            }

            sendData({ done: true })
            controller.close()
            return
          }

          // ── Standard LLM loop ──────────────────────────────────────────────────
          const messages: Groq.Chat.ChatCompletionMessageParam[] = [
            { role: 'system', content: SYSTEM_PROMPT },
            ...chatHistory,
            { role: 'user', content: message },
          ]

          let toolCallsMade: { name: string; args: any; result: any }[] = []
          let iterations = 0
          const maxIterations = 5

          while (iterations < maxIterations) {
            let response
            try {
              response = await createStreamingCompletion({
                messages,
                tools: toolDefinitions,
                tool_choice: 'auto',
                max_tokens: 2048,
              })
            } catch (err: any) {
              if (err?.error?.error?.code === 'tool_use_failed' || (err.message && err.message.includes('tool_use_failed'))) {
                messages.push({
                  role: 'system',
                  content: 'Your last tool call failed with a syntax error. Please try calling the tool again with correct syntax.',
                })
                iterations++
                continue
              }
              throw err
            }

            let isToolCall = false
            let currentToolCalls: any[] = []
            let assistantContent = ''

            for await (const chunk of response) {
              const delta = chunk.choices[0]?.delta
              if (delta?.tool_calls) {
                isToolCall = true
                for (const tc of delta.tool_calls) {
                  const index = tc.index
                  if (!currentToolCalls[index]) {
                    currentToolCalls[index] = { id: tc.id || '', type: 'function', function: { name: '', arguments: '' } }
                  }
                  if (tc.id && !currentToolCalls[index].id) {
                    currentToolCalls[index].id = tc.id
                  }
                  if (tc.function?.name) {
                    currentToolCalls[index].function.name += tc.function.name
                  }
                  if (tc.function?.arguments) {
                    currentToolCalls[index].function.arguments += tc.function.arguments
                  }
                }
              }
              if (delta?.content) {
                assistantContent += delta.content
                sendData({ content: delta.content })
              }
            }

            messages.push({
              role: 'assistant',
              content: assistantContent || null,
              ...(isToolCall ? { tool_calls: currentToolCalls } : {})
            })

            if (!isToolCall) {
              const finalReply = assistantContent || 'Done.'
              if (conversationId) {
                await supabase.from('ai_messages').insert([
                  { conversation_id: conversationId, role: 'user', content: message },
                  { conversation_id: conversationId, role: 'assistant', content: finalReply, tool_calls: toolCallsMade },
                ])
                await supabase
                  .from('ai_conversations')
                  .update({ updated_at: new Date().toISOString() })
                  .eq('id', conversationId)
              }
              sendData({ done: true })
              controller.close()
              return
            }

            for (const toolCall of currentToolCalls) {
              if (!toolCall) continue
              const toolName = toolCall.function?.name || ''
              let toolArgs: any = {}
              let toolResult: any
              let parseError = false

              try {
                const parsed = JSON.parse(toolCall.function?.arguments || '{}')
                toolArgs = parsed === null ? {} : parsed
              } catch (e: any) {
                parseError = true
                toolResult = { error: `Invalid JSON arguments: ${e.message}` }
              }

              if (!parseError) {
                if (requiresConfirmation(toolName)) {
                  sendData({
                    type: 'confirmation_required',
                    toolCallId: toolCall.id,
                    toolName,
                    toolArgs,
                    message: formatConfirmationMessage(toolName, toolArgs),
                  })
                  controller.close()
                  return
                }

                const handler = toolHandlers[toolName]
                if (handler) {
                  toolResult = await handler(toolArgs)
                } else {
                  toolResult = { error: `Unknown tool: ${toolName}` }
                }
              }

              toolCallsMade.push({ name: toolName, args: toolArgs, result: toolResult })

              messages.push({
                role: 'tool',
                tool_call_id: toolCall.id,
                content: JSON.stringify(toolResult),
              })
            }

            iterations++
          }

          sendError('Maximum iterations reached. Please try again.')
        } catch (err: any) {
          console.error('Stream error:', err)
          sendError(err.message)
        }
      }
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
      }
    })
  } catch (error: any) {
    console.error('AI Chat error:', error?.message || 'Unknown error')
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
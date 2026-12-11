import { describe, it, expect, vi, afterEach } from 'vitest'
import { streamChat } from '@/lib/ai/stream'

function makeSSEStream(chunks: string[]) {
  const encoder = new TextEncoder()
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk))
      }
      controller.close()
    },
  })
}

describe('streamChat', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('forwards SSE error payloads to onError without calling onComplete', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(makeSSEStream(['data: {"error":"Model not found"}\n\n']), { status: 200 })
    )

    const onChunk = vi.fn()
    const onComplete = vi.fn()
    const onError = vi.fn()

    await streamChat({ message: 'hi' }, onChunk, onComplete, onError)

    expect(onError).toHaveBeenCalledTimes(1)
    expect(onError.mock.calls[0][0].message).toBe('Model not found')
    expect(onComplete).not.toHaveBeenCalled()
    expect(onChunk).not.toHaveBeenCalled()
  })

  it('streams chunks and calls onComplete with full text', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        makeSSEStream([
          'data: {"content":"Hello "}\n\n',
          'data: {"content":"CRM"}\n\n',
          'data: {"done":true}\n\n',
          'data: [DONE]\n\n',
        ]),
        { status: 200 }
      )
    )

    const onChunk = vi.fn()
    const onComplete = vi.fn()
    const onError = vi.fn()

    await streamChat({ message: 'hi' }, onChunk, onComplete, onError)

    expect(onError).not.toHaveBeenCalled()
    expect(onChunk).toHaveBeenNthCalledWith(1, 'Hello ')
    expect(onChunk).toHaveBeenNthCalledWith(2, 'CRM')
    expect(onComplete).toHaveBeenCalledWith('Hello CRM')
  })

  it('handles confirmation_required without calling onComplete', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        makeSSEStream([
          'data: {"type":"confirmation_required","toolCallId":"1","toolName":"create_contact","toolArgs":{"first_name":"Jane"},"message":"Create Jane?"}\n\n',
        ]),
        { status: 200 }
      )
    )

    const onChunk = vi.fn()
    const onComplete = vi.fn()
    const onError = vi.fn()
    const onConfirmation = vi.fn()

    await streamChat({ message: 'create Jane' }, onChunk, onComplete, onError, onConfirmation)

    expect(onConfirmation).toHaveBeenCalledTimes(1)
    expect(onConfirmation.mock.calls[0][0].toolName).toBe('create_contact')
    expect(onComplete).not.toHaveBeenCalled()
    expect(onError).not.toHaveBeenCalled()
  })
})

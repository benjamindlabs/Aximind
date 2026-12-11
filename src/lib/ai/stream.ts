export async function streamChat(
  body: any,
  onChunk: (chunk: string) => void,
  onComplete: (fullText: string) => void,
  onError: (error: Error) => void,
  onConfirmation?: (data: any) => void
) {
  try {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}))
      throw new Error(errData.error || `Request failed (${res.status})`)
    }

    const reader = res.body?.getReader()
    const decoder = new TextDecoder()
    let fullText = ''

    if (!reader) throw new Error('No readable stream')

    let buffer = ''

    const handleEvent = (line: string): 'continue' | 'return' => {
      if (!line.startsWith('data: ')) return 'continue'
      const dataStr = line.slice(6).trim()
      if (!dataStr || dataStr === '[DONE]') return 'continue'

      let data: any
      try {
        data = JSON.parse(dataStr)
      } catch {
        console.warn('Failed to parse SSE line', line)
        return 'continue'
      }

      if (data.error) {
        throw new Error(data.error)
      }
      if (data.type === 'confirmation_required') {
        if (onConfirmation) onConfirmation(data)
        return 'return'
      }
      if (data.content) {
        fullText += data.content
        onChunk(data.content)
      }
      return 'continue'
    }

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })

      const events = buffer.split('\n\n')
      buffer = events.pop() || ''

      for (const event of events) {
        for (const line of event.split('\n')) {
          if (handleEvent(line.trim()) === 'return') return
        }
      }
    }

    if (buffer.trim()) {
      for (const line of buffer.split('\n')) {
        if (handleEvent(line.trim()) === 'return') return
      }
    }

    onComplete(fullText)
  } catch (err: any) {
    onError(err instanceof Error ? err : new Error(err?.message || 'Request failed'))
  }
}

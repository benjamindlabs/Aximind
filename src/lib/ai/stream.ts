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
      body: JSON.stringify(body)
    });
    
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'Request failed');
    }

    const reader = res.body?.getReader();
    const decoder = new TextDecoder();
    let fullText = '';

    if (!reader) throw new Error('No readable stream');

    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      
      const lines = buffer.split('\n\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const dataStr = line.slice(6);
          if (dataStr === '[DONE]') continue;
          
          try {
            const data = JSON.parse(dataStr);
            if (data.done) {
              // Completion handled after loop
            } else if (data.type === 'confirmation_required') {
              if (onConfirmation) onConfirmation(data);
              return;
            } else if (data.content) {
              fullText += data.content;
              onChunk(data.content);
            } else if (data.error) {
              throw new Error(data.error);
            }
          } catch (e) {
            console.warn('Failed to parse SSE line', line);
          }
        }
      }
    }
    
    // Process any remaining buffer if it looks like a complete event
    if (buffer.startsWith('data: ')) {
      const dataStr = buffer.slice(6);
      if (dataStr !== '[DONE]') {
        try {
          const data = JSON.parse(dataStr);
          if (data.content) {
            fullText += data.content;
            onChunk(data.content);
          }
        } catch (e) {
          // Ignore partial final event
        }
      }
    }

    onComplete(fullText);
  } catch (err: any) {
    onError(err);
  }
}

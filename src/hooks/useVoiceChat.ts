'use client'

import * as React from 'react'

interface UseVoiceChatOptions {
  onTranscript: (text: string) => void
  onError?: (message: string) => void
  initialVoiceEnabled?: boolean
}

function cleanTextForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[(.*?)\]\((.*?)\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/#{1,6}\s+/g, '')
    .replace(/[*_~>|]/g, '')
    .replace(/\r?\n+/g, '. ')
    .replace(/\s+/g, ' ')
    .trim()
}

function splitSpeechChunks(text: string, maxLen = 220): string[] {
  if (text.length <= maxLen) return [text]
  const sentences = text.match(/[^.!?]+[.!?]*\s*/g) || [text]
  const chunks: string[] = []
  let current = ''

  for (const raw of sentences) {
    const sentence = raw.trim()
    if (!sentence) continue
    if (sentence.length > maxLen) {
      if (current) {
        chunks.push(current.trim())
        current = ''
      }
      const words = sentence.split(/\s+/)
      for (const word of words) {
        if ((current + ' ' + word).trim().length > maxLen) {
          if (current) chunks.push(current.trim())
          current = word
        } else {
          current = (current + ' ' + word).trim()
        }
      }
      continue
    }
    if ((current + ' ' + sentence).trim().length > maxLen) {
      if (current) chunks.push(current.trim())
      current = sentence
    } else {
      current = (current + ' ' + sentence).trim()
    }
  }
  if (current.trim()) chunks.push(current.trim())
  return chunks
}

function pickPreferredVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null
  return (
    voices.find(v => v.lang.toLowerCase().startsWith('en') && v.localService && v.default) ||
    voices.find(v => v.lang.toLowerCase().startsWith('en') && v.localService) ||
    voices.find(v => v.lang.toLowerCase() === 'en-us') ||
    voices.find(v => v.lang.toLowerCase().startsWith('en')) ||
    null
  )
}

/**
 * Shared hook managing microphone transcription (Web Speech API with Groq Whisper
 * MediaRecorder fallback) and resilient browser text-to-speech playback.
 */
export function useVoiceChat({
  onTranscript,
  onError,
  initialVoiceEnabled = true,
}: UseVoiceChatOptions) {
  const [isListening, setIsListening] = React.useState(false)
  const [isTranscribing, setIsTranscribing] = React.useState(false)
  const [voiceEnabled, setVoiceEnabledState] = React.useState(initialVoiceEnabled)

  const onTranscriptRef = React.useRef(onTranscript)
  const onErrorRef = React.useRef(onError)
  const voiceEnabledRef = React.useRef(initialVoiceEnabled)
  const isListeningRef = React.useRef(false)

  const recognitionRef = React.useRef<any>(null)
  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null)
  const mediaStreamRef = React.useRef<MediaStream | null>(null)
  const audioChunksRef = React.useRef<Blob[]>([])
  const activeUtterancesRef = React.useRef<SpeechSynthesisUtterance[]>([])
  const speakTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const speechUnlockedRef = React.useRef(false)

  React.useEffect(() => {
    onTranscriptRef.current = onTranscript
  }, [onTranscript])

  React.useEffect(() => {
    onErrorRef.current = onError
  }, [onError])

  const stopMediaStream = React.useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop())
      mediaStreamRef.current = null
    }
  }, [])

  const stopSpeaking = React.useCallback(() => {
    if (speakTimerRef.current) {
      clearTimeout(speakTimerRef.current)
      speakTimerRef.current = null
    }
    activeUtterancesRef.current = []
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // Ignore browser speech synthesis cancel errors
      }
    }
  }, [])

  const unlockVoice = React.useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis.getVoices()
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume()
      }
      if (!speechUnlockedRef.current && !window.speechSynthesis.speaking) {
        const primer = new SpeechSynthesisUtterance('')
        primer.volume = 0
        window.speechSynthesis.speak(primer)
        speechUnlockedRef.current = true
      }
    } catch {
      // Ignore unlock failures on restricted browsers
    }
  }, [])

  const setVoiceEnabled = React.useCallback((next: boolean | ((prev: boolean) => boolean)) => {
    setVoiceEnabledState(prev => {
      const resolved = typeof next === 'function' ? next(prev) : next
      voiceEnabledRef.current = resolved
      if (!resolved) {
        stopSpeaking()
      } else {
        unlockVoice()
      }
      return resolved
    })
  }, [stopSpeaking, unlockVoice])

  // Preload browser speech voices
  React.useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const loadVoices = () => window.speechSynthesis.getVoices()
    loadVoices()
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices)
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices)
    }
  }, [])

  // Cleanup on unmount
  React.useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort()
      } catch {
        // Ignore abort errors
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop()
        } catch {
          // Ignore stop errors
        }
      }
      stopMediaStream()
      stopSpeaking()
    }
  }, [stopMediaStream, stopSpeaking])

  const speakResponse = React.useCallback((text: string) => {
    if (!voiceEnabledRef.current) return
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return

    const clean = cleanTextForSpeech(text)
    if (clean.length < 2) return

    const chunks = splitSpeechChunks(clean)
    if (chunks.length === 0) return

    const synth = window.speechSynthesis
    const wasActive = synth.speaking || synth.pending

    if (speakTimerRef.current) {
      clearTimeout(speakTimerRef.current)
      speakTimerRef.current = null
    }
    if (wasActive) {
      try {
        synth.cancel()
      } catch {
        // Ignore cancel errors
      }
    }

    const enqueueChunks = () => {
      if (!voiceEnabledRef.current) return
      try {
        if (synth.paused) synth.resume()
      } catch {
        // Ignore resume errors
      }

      const voices = synth.getVoices()
      const preferredVoice = pickPreferredVoice(voices)
      const utterances: SpeechSynthesisUtterance[] = []

      chunks.forEach((chunk, index) => {
        const utterance = new SpeechSynthesisUtterance(chunk)
        utterance.rate = 1.0
        utterance.pitch = 1.0
        utterance.lang = preferredVoice?.lang || 'en-US'
        if (preferredVoice) {
          utterance.voice = preferredVoice
        }
        utterance.onend = () => {
          activeUtterancesRef.current = activeUtterancesRef.current.filter(u => u !== utterance)
        }
        utterance.onerror = (event: any) => {
          activeUtterancesRef.current = activeUtterancesRef.current.filter(u => u !== utterance)
          if (event?.error === 'interrupted' || event?.error === 'canceled') return
          console.error('Speech synthesis error:', event?.error || event)
        }
        utterances.push(utterance)
        if (index === 0) {
          activeUtterancesRef.current = utterances
        }
        synth.speak(utterance)
      })
    }

    // Wait briefly only when cancelling prior speech so Chromium doesn't drop the new utterance
    if (wasActive) {
      speakTimerRef.current = setTimeout(enqueueChunks, 60)
    } else {
      enqueueChunks()
    }
  }, [])

  const startMediaRecorderFallback = React.useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onErrorRef.current?.('Voice input is not supported in this browser.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      mediaStreamRef.current = stream
      audioChunksRef.current = []

      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : undefined
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
      mediaRecorderRef.current = recorder

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      recorder.onstop = async () => {
        stopMediaStream()
        isListeningRef.current = false
        setIsListening(false)

        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' })
        audioChunksRef.current = []
        if (blob.size < 256) return

        setIsTranscribing(true)
        try {
          const formData = new FormData()
          formData.append('audio', blob, 'voice.webm')
          const res = await fetch('/api/ai/transcribe', { method: 'POST', body: formData })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) {
            throw new Error(data.error || 'Voice transcription failed')
          }
          const transcript = (data.text || '').trim()
          if (transcript) {
            onTranscriptRef.current(transcript)
          } else {
            onErrorRef.current?.('Could not catch any speech. Please try again.')
          }
        } catch (err: any) {
          onErrorRef.current?.(err?.message || 'Voice transcription failed.')
        } finally {
          setIsTranscribing(false)
        }
      }

      recorder.start()
      isListeningRef.current = true
      setIsListening(true)
    } catch (err: any) {
      stopMediaStream()
      isListeningRef.current = false
      setIsListening(false)
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        onErrorRef.current?.('Microphone access denied. Please allow microphone permissions.')
      } else {
        onErrorRef.current?.('Unable to access microphone.')
      }
    }
  }, [stopMediaStream])

  const toggleListening = React.useCallback(() => {
    if (typeof window === 'undefined') return

    // Always unlock browser TTS on user interaction
    unlockVoice()
    stopSpeaking()

    // Stop active recording/listening if already running
    if (isListeningRef.current) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop()
      }
      try {
        recognitionRef.current?.stop()
      } catch {
        // Ignore stop errors
      }
      isListeningRef.current = false
      setIsListening(false)
      return
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition

    if (!SpeechRecognition) {
      void startMediaRecorderFallback()
      return
    }

    try {
      const recognition = new SpeechRecognition()
      recognition.continuous = false
      recognition.interimResults = false
      recognition.lang = 'en-US'
      recognitionRef.current = recognition

      recognition.onresult = (event: any) => {
        const transcript = event?.results?.[0]?.[0]?.transcript?.trim()
        isListeningRef.current = false
        setIsListening(false)
        if (transcript) {
          onTranscriptRef.current(transcript)
        }
      }

      recognition.onerror = (event: any) => {
        const errCode = event?.error
        isListeningRef.current = false
        setIsListening(false)

        if (errCode === 'aborted') return
        if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
          onErrorRef.current?.('Microphone access denied. Please allow microphone permissions.')
          return
        }
        if (errCode === 'network' || errCode === 'audio-capture') {
          // Browser cloud speech recognition failed (common in Brave/offline/restricted networks); fall back to Whisper
          void startMediaRecorderFallback()
          return
        }
        if (errCode === 'no-speech') {
          onErrorRef.current?.('No speech detected. Please try again.')
          return
        }
        onErrorRef.current?.(`Voice input error: ${errCode || 'unknown'}`)
      }

      recognition.onend = () => {
        isListeningRef.current = false
        setIsListening(false)
      }

      isListeningRef.current = true
      setIsListening(true)
      recognition.start()
    } catch {
      isListeningRef.current = false
      setIsListening(false)
      void startMediaRecorderFallback()
    }
  }, [startMediaRecorderFallback, stopSpeaking, unlockVoice])

  return {
    isListening,
    isTranscribing,
    voiceEnabled,
    setVoiceEnabled,
    toggleListening,
    speakResponse,
    stopSpeaking,
    unlockVoice,
  }
}

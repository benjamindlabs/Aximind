import { SeverityNumber } from '@opentelemetry/api-logs'

type LogSeverity = 'INFO' | 'WARN' | 'ERROR' | 'DEBUG'

export function sendLog(severity: LogSeverity, message: string, attributes?: Record<string, any>) {
  const logger = (globalThis as any).__posthogLogger
  if (!logger) {
    console.warn('PostHog logger not initialized')
    return
  }

  const severityMap = {
    INFO: SeverityNumber.INFO,
    WARN: SeverityNumber.WARN,
    ERROR: SeverityNumber.ERROR,
    DEBUG: SeverityNumber.DEBUG,
  }

  logger.emit({
    severityNumber: severityMap[severity],
    severityText: severity,
    body: message,
    attributes: {
      ...attributes,
      environment: process.env.NODE_ENV || 'development',
      timestamp: new Date().toISOString(),
    },
  })
}

// Convenience functions
export const logInfo = (message: string, attrs?: Record<string, any>) => 
  sendLog('INFO', message, attrs)

export const logError = (message: string, attrs?: Record<string, any>) => 
  sendLog('ERROR', message, attrs)

export const logWarn = (message: string, attrs?: Record<string, any>) => 
  sendLog('WARN', message, attrs)

export const logDebug = (message: string, attrs?: Record<string, any>) => 
  sendLog('DEBUG', message, attrs)

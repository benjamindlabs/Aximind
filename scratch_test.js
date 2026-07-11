import { LoggerProvider, SimpleLogRecordProcessor } from '@opentelemetry/sdk-logs';
import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-http';

const exporter = new OTLPLogExporter();
const p = new LoggerProvider({
  processors: [new SimpleLogRecordProcessor(exporter)]
});
console.log('Success');

import { CallToolRequestSchema, CallToolResultSchema } from '@modelcontextprotocol/sdk/types.js';

type CallToolRequest = typeof CallToolRequestSchema._output;
type CallToolResult = typeof CallToolResultSchema._output;

export const toolSpec = {
  name: 'current_timestamp',
  description: 'Get the current timestamp in various formats (ISO 8601, Unix epoch, or both)',
  inputSchema: {
    type: 'object' as const,
    properties: {
      format: {
        type: 'string',
        description: 'The format to return: "iso" for ISO 8601, "unix" for Unix epoch seconds, "both" for both formats',
        enum: ['iso', 'unix', 'both'],
        default: 'both'
      },
      timezone: {
        type: 'string',
        description: 'Optional timezone for ISO format (e.g., "UTC", "America/New_York"). Defaults to UTC.',
        default: 'UTC'
      }
    },
  }
};

export const currentTimestampHandler = async (
  request: CallToolRequest
): Promise<CallToolResult> => {
  const args = request.params.arguments as { format?: string; timezone?: string } | undefined;
  const format = args?.format || 'both';
  const timezone = args?.timezone || 'UTC';

  const now = new Date();

  let result: Record<string, string | number> = {};

  if (format === 'unix' || format === 'both') {
    result.unix = Math.floor(now.getTime() / 1000);
  }

  if (format === 'iso' || format === 'both') {
    try {
      result.iso = now.toLocaleString('sv-SE', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).replace(' ', 'T') + 'Z';

      // For UTC, use native ISO string which is cleaner
      if (timezone === 'UTC') {
        result.iso = now.toISOString();
      }

      result.timezone = timezone;
    } catch {
      // If invalid timezone, fall back to UTC
      result.iso = now.toISOString();
      result.timezone = 'UTC';
      result.error = `Invalid timezone "${timezone}", using UTC`;
    }
  }

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(result, null, 2)
      }
    ]
  };
};

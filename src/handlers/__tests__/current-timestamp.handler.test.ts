import { currentTimestampHandler } from '../current-timestamp.handler.js';
import { CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js';

type CallToolRequest = typeof CallToolRequestSchema._output;

// Helper to extract text from content, handling union type
const getText = (content: { type: string; text?: string }[]): string => {
  const item = content[0];
  if (item && 'text' in item && typeof item.text === 'string') {
    return item.text;
  }
  throw new Error('Expected text content');
};

describe('currentTimestampHandler', () => {
  it('should return both unix and iso timestamps by default', async () => {
    const request: CallToolRequest = {
      method: 'tools/call',
      params: {
        name: 'current_timestamp',
        arguments: {}
      }
    };

    const result = await currentTimestampHandler(request);
    const parsed = JSON.parse(getText(result.content));

    expect(parsed).toHaveProperty('unix');
    expect(parsed).toHaveProperty('iso');
    expect(parsed).toHaveProperty('timezone');
    expect(typeof parsed.unix).toBe('number');
    expect(typeof parsed.iso).toBe('string');
    expect(parsed.timezone).toBe('UTC');
  });

  it('should return only unix timestamp when format is "unix"', async () => {
    const request: CallToolRequest = {
      method: 'tools/call',
      params: {
        name: 'current_timestamp',
        arguments: { format: 'unix' }
      }
    };

    const result = await currentTimestampHandler(request);
    const parsed = JSON.parse(getText(result.content));

    expect(parsed).toHaveProperty('unix');
    expect(parsed).not.toHaveProperty('iso');
    expect(typeof parsed.unix).toBe('number');
  });

  it('should return only iso timestamp when format is "iso"', async () => {
    const request: CallToolRequest = {
      method: 'tools/call',
      params: {
        name: 'current_timestamp',
        arguments: { format: 'iso' }
      }
    };

    const result = await currentTimestampHandler(request);
    const parsed = JSON.parse(getText(result.content));

    expect(parsed).toHaveProperty('iso');
    expect(parsed).toHaveProperty('timezone');
    expect(parsed).not.toHaveProperty('unix');
    expect(typeof parsed.iso).toBe('string');
  });

  it('should return valid ISO 8601 format', async () => {
    const request: CallToolRequest = {
      method: 'tools/call',
      params: {
        name: 'current_timestamp',
        arguments: { format: 'iso' }
      }
    };

    const result = await currentTimestampHandler(request);
    const parsed = JSON.parse(getText(result.content));

    // ISO 8601 format: YYYY-MM-DDTHH:mm:ss.sssZ
    expect(parsed.iso).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
  });

  it('should return a unix timestamp within reasonable range', async () => {
    const request: CallToolRequest = {
      method: 'tools/call',
      params: {
        name: 'current_timestamp',
        arguments: { format: 'unix' }
      }
    };

    const before = Math.floor(Date.now() / 1000);
    const result = await currentTimestampHandler(request);
    const after = Math.floor(Date.now() / 1000);
    const parsed = JSON.parse(getText(result.content));

    expect(parsed.unix).toBeGreaterThanOrEqual(before);
    expect(parsed.unix).toBeLessThanOrEqual(after);
  });

  it('should handle timezone parameter', async () => {
    const request: CallToolRequest = {
      method: 'tools/call',
      params: {
        name: 'current_timestamp',
        arguments: { format: 'iso', timezone: 'America/New_York' }
      }
    };

    const result = await currentTimestampHandler(request);
    const parsed = JSON.parse(getText(result.content));

    expect(parsed.timezone).toBe('America/New_York');
  });

  it('should handle invalid timezone gracefully', async () => {
    const request: CallToolRequest = {
      method: 'tools/call',
      params: {
        name: 'current_timestamp',
        arguments: { format: 'iso', timezone: 'Invalid/Timezone' }
      }
    };

    const result = await currentTimestampHandler(request);
    const parsed = JSON.parse(getText(result.content));

    // Should fall back to UTC
    expect(parsed.timezone).toBe('UTC');
    expect(parsed).toHaveProperty('error');
  });
});

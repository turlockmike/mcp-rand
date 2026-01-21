import { generateDicewareHandler, toolSpec } from '../generate-diceware.handler.js';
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

describe('generate_diceware', () => {
  describe('toolSpec', () => {
    it('should have correct name', () => {
      expect(toolSpec.name).toBe('generate_diceware');
    });

    it('should have a description mentioning Diceware', () => {
      expect(toolSpec.description).toContain('Diceware');
    });

    it('should define wordCount, separator, and capitalize properties', () => {
      const properties = toolSpec.inputSchema.properties;
      expect(properties.wordCount).toBeDefined();
      expect(properties.separator).toBeDefined();
      expect(properties.capitalize).toBeDefined();
    });
  });

  describe('generateDicewareHandler', () => {
    it('should generate passphrase with default word count (6 words)', async () => {
      const request: CallToolRequest = {
        method: 'tools/call',
        params: {
          name: 'generate_diceware',
          arguments: {}
        }
      };

      const result = await generateDicewareHandler(request);
      const text = getText(result.content);

      const passphraseMatch = text.match(/^(.+)\n\n\(\d+ words/);
      expect(passphraseMatch).toBeTruthy();

      const passphrase = passphraseMatch![1];
      const words = passphrase.split(' ');
      expect(words.length).toBe(6);
    });

    it('should generate passphrase with custom word count', async () => {
      const request: CallToolRequest = {
        method: 'tools/call',
        params: {
          name: 'generate_diceware',
          arguments: { wordCount: 4 }
        }
      };

      const result = await generateDicewareHandler(request);
      const text = getText(result.content);
      const passphrase = text.split('\n\n')[0];
      const words = passphrase.split(' ');
      expect(words.length).toBe(4);
      expect(text).toContain('4 words');
    });

    it('should use custom separator', async () => {
      const request: CallToolRequest = {
        method: 'tools/call',
        params: {
          name: 'generate_diceware',
          arguments: { wordCount: 3, separator: '-' }
        }
      };

      const result = await generateDicewareHandler(request);
      const text = getText(result.content);
      const passphrase = text.split('\n\n')[0];
      expect(passphrase).toContain('-');
      expect(passphrase.split('-').length).toBe(3);
    });

    it('should capitalize words when requested', async () => {
      const request: CallToolRequest = {
        method: 'tools/call',
        params: {
          name: 'generate_diceware',
          arguments: { wordCount: 3, capitalize: true }
        }
      };

      const result = await generateDicewareHandler(request);
      const text = getText(result.content);
      const passphrase = text.split('\n\n')[0];
      const words = passphrase.split(' ');

      // Each word should start with uppercase
      for (const word of words) {
        expect(word[0]).toBe(word[0].toUpperCase());
      }
    });

    it('should include entropy estimate in output', async () => {
      const request: CallToolRequest = {
        method: 'tools/call',
        params: {
          name: 'generate_diceware',
          arguments: { wordCount: 5 }
        }
      };

      const result = await generateDicewareHandler(request);
      const text = getText(result.content);
      // 5 words * 12.9 bits = ~64 bits
      expect(text).toContain('~64 bits of entropy');
    });

    it('should reject word count below minimum (3)', async () => {
      const request: CallToolRequest = {
        method: 'tools/call',
        params: {
          name: 'generate_diceware',
          arguments: { wordCount: 2 }
        }
      };

      await expect(generateDicewareHandler(request)).rejects.toThrow();
    });

    it('should reject word count above maximum (10)', async () => {
      const request: CallToolRequest = {
        method: 'tools/call',
        params: {
          name: 'generate_diceware',
          arguments: { wordCount: 11 }
        }
      };

      await expect(generateDicewareHandler(request)).rejects.toThrow();
    });

    it('should generate different passphrases on each call', async () => {
      const request: CallToolRequest = {
        method: 'tools/call',
        params: {
          name: 'generate_diceware',
          arguments: {}
        }
      };

      const results = await Promise.all([
        generateDicewareHandler(request),
        generateDicewareHandler(request),
        generateDicewareHandler(request),
      ]);

      const passphrases = results.map(r => getText(r.content).split('\n\n')[0]);
      const uniquePassphrases = new Set(passphrases);
      // With 7776 words, probability of collision is very low
      expect(uniquePassphrases.size).toBeGreaterThanOrEqual(2);
    });
  });
});

import { Injectable } from '@nestjs/common';
import { XhtmlValidationResult } from './types';
import sanitizeHtml from 'sanitize-html';

const ALLOWED_TAGS = ['a', 'code', 'i', 'strong'] as const;

@Injectable()
export class HtmlService {
  validateXhtml(input: string): XhtmlValidationResult {
    const tagPattern = /<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g;

    const stack: string[] = [];

    let match: RegExpExecArray | null;
    while ((match = tagPattern.exec(input)) !== null) {
      const isClosing = match[1] === '/';
      const tagName = match[2].toLowerCase();
      const rawAttrs = match[3] ?? '';
      const selfClosing = /\/\s*$/.test(rawAttrs);

      if (!ALLOWED_TAGS.includes(tagName as (typeof ALLOWED_TAGS)[number])) {
        return {
          valid: false,
          error: `Tag <${tagName}> is not allowed. Allowed tags: ${ALLOWED_TAGS.map(
            (t) => `<${t}>`,
          ).join(', ')}.`,
        };
      }

      if (selfClosing) {
        continue;
      }

      if (isClosing) {
        const last = stack.pop();
        if (last !== tagName) {
          return {
            valid: false,
            error: last
              ? `Tag <${last}> must be closed before </${tagName}>.`
              : `Unexpected closing tag </${tagName}>.`,
          };
        }
      } else {
        stack.push(tagName);
      }
    }

    if (stack.length > 0) {
      return {
        valid: false,
        error: `Unclosed tag(s): ${stack.map((t) => `<${t}>`).join(', ')}.`,
      };
    }

    return { valid: true };
  }

  sanitize(input: string): string {
    return sanitizeHtml(input, {
      allowedTags: [...ALLOWED_TAGS],
      allowedAttributes: {
        a: ['href', 'title', 'rel', 'target'],
      },
      allowedSchemes: ['http', 'https', 'mailto'],
      transformTags: {
        a: sanitizeHtml.simpleTransform('a', {
          rel: 'nofollow noopener noreferrer',
          target: '_blank',
        }),
      },
      disallowedTagsMode: 'discard',
    }).trim();
  }

  get allowedTags(): string[] {
    return [...ALLOWED_TAGS];
  }
}

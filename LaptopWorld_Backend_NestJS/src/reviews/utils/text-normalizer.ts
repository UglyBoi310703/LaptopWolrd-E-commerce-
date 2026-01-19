/**
 * Text Normalizer for Vietnamese
 * Chuẩn hóa text tiếng Việt để xử lý tốt hơn
 */

export class TextNormalizer {
  /**
   * Normalize Vietnamese text:
   * - Remove diacritics (optional)
   * - Normalize spaces
   * - Remove special characters (optional)
   * - Lowercase
   */
  static normalize(
    text: string,
    options: {
      removeDiacritics?: boolean;
      removeSpecialChars?: boolean;
      lowercase?: boolean;
    } = {},
  ): string {
    let normalized = text;

    const {
      removeDiacritics = false,
      removeSpecialChars = false,
      lowercase = true,
    } = options;

    // Lowercase
    if (lowercase) {
      normalized = normalized.toLowerCase();
    }

    // Remove diacritics (á -> a, ế -> e, etc.)
    if (removeDiacritics) {
      normalized = normalized
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    }

    // Normalize spaces (multiple spaces -> single space)
    normalized = normalized.replace(/\s+/g, ' ').trim();

    // Remove special characters (keep Vietnamese letters, numbers, basic punctuation)
    if (removeSpecialChars) {
      normalized = normalized.replace(
        /[^\w\s\u00C0-\u1EF9]/g,
        '',
      );
    }

    return normalized;
  }

  /**
   * Normalize for moderation (keep Vietnamese characters but normalize spaces)
   */
  static normalizeForModeration(text: string): string {
    return this.normalize(text, {
      removeDiacritics: false, // Keep diacritics for better context
      removeSpecialChars: false,
      lowercase: true,
    });
  }

  /**
   * Normalize for comparison (remove diacritics for fuzzy matching)
   */
  static normalizeForComparison(text: string): string {
    return this.normalize(text, {
      removeDiacritics: true,
      removeSpecialChars: false,
      lowercase: true,
    });
  }
}


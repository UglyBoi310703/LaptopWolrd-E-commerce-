/**
 * Vietnamese Profanity Filter
 * Rule-based filter để phát hiện từ ngữ không phù hợp trong tiếng Việt
 */

export class VietnameseProfanityFilter {
  // Danh sách từ cấm (có thể mở rộng)
  private static readonly PROFANITY_WORDS = [
    // Từ ngữ thô tục phổ biến
    'ngu dốt',
    'ngu',
    'dốt',
    'đần',
    'đồ ngu',
    'thằng ngu',
    'con ngu',
    'ngu si',
    'ngu xuẩn',
    'đần độn',
    'đồ dốt',
    'thằng dốt',
    'con dốt',
    'ngu l',
    'ngu vl',
    'ngu vcl',
    
    // Từ ngữ tục tĩu
    'dmm',
    'dm',
    'đmm',
    'đm',
    'dcm',
    'đcm',
    'dcmm',
    'đcmm',
    'dit me',
    'địt mẹ',
    'ditmemay',
    'địt mẹ mày',
    'địt',
    'đụ',
    'đéo',
    'đếch',
    'đách',
    'đách gì',
    'đéo gì',
    'đếch gì',
    'mịa',
    'mẹ mày',
    'mày mẹ',
    'con mẹ',
    'bố mày',
    'bố tổ',
    'thằng bố',
    
    // Từ ngữ xúc phạm
    'chó',
    'đồ chó',
    'thằng chó',
    'con chó',
    'súc vật',
    'đồ súc vật',
    'cái l',
    'đồ khốn nạn',
    'thằng khốn nạn',
    'con khốn nạn',
    'khốn nạn',
    'cặn bã',
    
    // Từ ngữ khác
    'cút',
    'biến',
    'đi chết',
    'chết tiệt',
    'đồ khốn',
    'thằng khốn',
    'con khốn',
    'đồ ngu dốt',
    'ngu dốt dmm',
    'cặc',
    'lồn',
    'buồi',
    'cái lồn',
    'đĩ',
    'điếm',
    'đồ điếm',
    'con điếm',
    'đồ đĩ',
    'con đĩ',
    'ml',
    'vl',
    'vcl',
    'vcđ',
  ];

  /**
   * Normalize text để so sánh (remove diacritics, lowercase, remove spaces)
   */
  private static normalizeForComparison(text: string): string {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
      .replace(/\s+/g, ' ') // Normalize spaces
      .trim();
  }

  /** Strip punctuation to improve matching when user chèn ký tự đặc biệt */
  private static stripPunctuation(text: string): string {
    return text
      // Giữ chữ và số, thay phần còn lại bằng space
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Kiểm tra xem text có chứa từ cấm không
   */
  static check(text: string): { flagged: boolean; matchedWords: string[] } {
    const normalizedText = this.normalizeForComparison(text);
    const normalizedNoPunct = this.stripPunctuation(normalizedText);
    const matchedWords: string[] = [];

    // Sắp xếp từ dài nhất trước để match cụm từ trước (ví dụ: "ngu dốt dmm" trước "ngu dốt")
    const sortedWords = [...this.PROFANITY_WORDS].sort(
      (a, b) => b.length - a.length,
    );

    for (const word of sortedWords) {
      const normalizedWord = this.normalizeForComparison(word);
      
      // Nếu là cụm từ (có space), tìm trực tiếp trong text
      if (normalizedWord.includes(' ')) {
        if (
          normalizedText.includes(normalizedWord) ||
          normalizedNoPunct.includes(normalizedWord.replace(/\s+/g, ' '))
        ) {
          matchedWords.push(word);
          // Không cần check các từ con nữa vì đã match cụm từ
          continue;
        }
      } else {
        // Nếu là từ đơn, dùng word boundary để tránh false positive
        const escapedWord = normalizedWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`\\b${escapedWord}\\b`, 'i');
        const regexNoPunct = new RegExp(`\\b${escapedWord}\\b`, 'i');
        
        if (regex.test(normalizedText)) {
          matchedWords.push(word);
          continue;
        }

        // Thử lại trên chuỗi đã bỏ dấu câu để bắt trường hợp chèn ký tự
        if (regexNoPunct.test(normalizedNoPunct)) {
          matchedWords.push(word);
        }
      }
    }

    return {
      flagged: matchedWords.length > 0,
      matchedWords: [...new Set(matchedWords)], // Remove duplicates
    };
  }

  /**
   * Thêm từ vào danh sách cấm (có thể dùng để mở rộng)
   */
  static addProfanityWord(word: string): void {
    if (!this.PROFANITY_WORDS.includes(word)) {
      this.PROFANITY_WORDS.push(word);
    }
  }
}


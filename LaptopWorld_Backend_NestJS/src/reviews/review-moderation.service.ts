import { Injectable, Logger } from '@nestjs/common';
import { VietnameseProfanityFilter } from './utils/vietnamese-profanity-filter';
import { TextNormalizer } from './utils/text-normalizer';

export interface ModerationResult {
  flagged: boolean;
  flagReason?: string;
  step?: string; // Bước nào phát hiện vi phạm
  matchedWords?: string[]; // Từ ngữ vi phạm (nếu có)
}

export interface ModerationPipelineResult extends ModerationResult {
  steps: {
    ruleBased: { flagged: boolean; matchedWords?: string[] };
    normalized: string;
    openai?: { flagged: boolean; reason?: string };
    gptContext?: { flagged: boolean; reason?: string };
  };
}

@Injectable()
export class ReviewModerationService {
  private readonly logger = new Logger(ReviewModerationService.name);
  private readonly apiKey = process.env.OPENAI_API_KEY;
  private readonly moderationEndpoint = 'https://api.openai.com/v1/moderations';
  private readonly chatEndpoint = 'https://api.openai.com/v1/chat/completions';
  private readonly moderationModel = 'omni-moderation-latest';
  private readonly gptModel = 'gpt-4o-mini'; // Hoặc gpt-3.5-turbo

  /**
   * BƯỚC 1: Rule-based filter (Vietnamese profanity)
   * Chạy đồng bộ, nhanh, không cần API
   */
  checkRuleBased(comment: string): { flagged: boolean; matchedWords: string[] } {
    return VietnameseProfanityFilter.check(comment);
  }

  /**
   * BƯỚC 2: Normalize text
   */
  normalizeText(comment: string): string {
    return TextNormalizer.normalizeForModeration(comment);
  }

  /**
   * BƯỚC 3: OpenAI Moderation API
   */
  async checkOpenAIModeration(
    comment: string,
  ): Promise<{ flagged: boolean; reason?: string }> {
    if (!this.apiKey) {
      this.logger.warn('OPENAI_API_KEY not set, skipping OpenAI moderation');
      return { flagged: false };
    }

    try {
      const response = await fetch(this.moderationEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.moderationModel,
          input: comment,
        }),
      });

      if (!response.ok) {
        const text = await response.text();
        this.logger.warn(
          `OpenAI moderation failed: ${response.status} - ${text}`,
        );
        return { flagged: false };
      }

      const data = await response.json();
      const result = data?.results?.[0];

      if (!result) {
        return { flagged: false };
      }

      const flagged = !!result.flagged;
      const reason = result?.category_scores
        ? `OpenAI flagged: ${Object.entries(result.category_scores)
            .filter(([, score]: [string, number]) => (score as number) >= 0.3)
            .map(([cat]) => cat)
            .join(', ')}`
        : undefined;

      return { flagged, reason };
    } catch (error) {
      this.logger.error('OpenAI moderation error', error as Error);
      return { flagged: false };
    }
  }

  /**
   * BƯỚC 4 (Optional): GPT check ngữ cảnh
   * Kiểm tra ngữ cảnh để tránh false positive
   */
  async checkGPTContext(
    comment: string,
  ): Promise<{ flagged: boolean; reason?: string }> {
    if (!this.apiKey) {
      this.logger.warn('OPENAI_API_KEY not set, skipping GPT context check');
      return { flagged: false };
    }

    try {
      const response = await fetch(this.chatEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.gptModel,
          messages: [
            {
              role: 'system',
              content: `Bạn là một hệ thống kiểm duyệt nội dung cho đánh giá sản phẩm điện tử.
Hãy phân tích đánh giá sau và xác định xem có chứa nội dung không phù hợp không.
Trả lời chỉ bằng JSON: {"flagged": true/false, "reason": "lý do ngắn gọn"}`,
            },
            {
              role: 'user',
              content: `Đánh giá: "${comment}"`,
            },
          ],
          temperature: 0.3,
          max_tokens: 150,
        }),
      });

      if (!response.ok) {
        const text = await response.text();
        this.logger.warn(`GPT context check failed: ${response.status} - ${text}`);
        return { flagged: false };
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content;

      if (!content) {
        return { flagged: false };
      }

      try {
        const result = JSON.parse(content);
        return {
          flagged: result.flagged === true,
          reason: result.reason || 'GPT context check',
        };
      } catch {
        // Nếu không parse được JSON, coi như không flagged
        this.logger.warn('GPT returned invalid JSON, treating as not flagged');
        return { flagged: false };
      }
    } catch (error) {
      this.logger.error('GPT context check error', error as Error);
      return { flagged: false };
    }
  }

  /**
   * Pipeline đầy đủ: Chạy tất cả các bước kiểm duyệt
   * @param comment Nội dung đánh giá
   * @param options Các tùy chọn
   * @returns Kết quả kiểm duyệt
   */
  async moderateFullPipeline(
    comment: string,
    options: {
      skipGPTContext?: boolean; // Bỏ qua bước GPT nếu true
    } = {},
  ): Promise<ModerationPipelineResult> {
    const steps = {
      ruleBased: { flagged: false, matchedWords: [] as string[] },
      normalized: '',
      openai: undefined as { flagged: boolean; reason?: string } | undefined,
      gptContext: undefined as { flagged: boolean; reason?: string } | undefined,
    };

    // BƯỚC 1: Rule-based filter (VN profanity)
    const ruleBasedResult = this.checkRuleBased(comment);
    steps.ruleBased = ruleBasedResult;

    if (ruleBasedResult.flagged) {
      return {
        flagged: true,
        flagReason: `Phát hiện từ ngữ không phù hợp: ${ruleBasedResult.matchedWords.join(', ')}`,
        step: 'rule-based',
        matchedWords: ruleBasedResult.matchedWords,
        steps,
      };
    }

    // BƯỚC 2: Normalize text
    const normalized = this.normalizeText(comment);
    steps.normalized = normalized;

    // BƯỚC 3: OpenAI Moderation
    const openaiResult = await this.checkOpenAIModeration(normalized);
    steps.openai = openaiResult;

    if (openaiResult.flagged) {
      return {
        flagged: true,
        flagReason: openaiResult.reason,
        step: 'openai',
        steps,
      };
    }

    // BƯỚC 4 (Optional): GPT check ngữ cảnh
    if (!options.skipGPTContext) {
      const gptResult = await this.checkGPTContext(comment);
      steps.gptContext = gptResult;

      if (gptResult.flagged) {
        return {
          flagged: true,
          flagReason: gptResult.reason,
          step: 'gpt-context',
          steps,
        };
      }
    }

    return {
      flagged: false,
      steps,
    };
  }

  /**
   * Moderate nhanh (chỉ rule-based) - dùng cho synchronous check
   */
  async moderateFast(comment: string): Promise<ModerationResult> {
    const ruleBasedResult = this.checkRuleBased(comment);

    if (ruleBasedResult.flagged) {
      return {
        flagged: true,
        flagReason: `Phát hiện từ ngữ không phù hợp: ${ruleBasedResult.matchedWords.join(', ')}`,
        step: 'rule-based',
        matchedWords: ruleBasedResult.matchedWords,
      };
    }

    return { flagged: false };
  }

  /**
   * Moderate đầy đủ (backward compatibility)
   */
  async moderate(comment: string): Promise<ModerationResult> {
    const result = await this.moderateFullPipeline(comment, {
      skipGPTContext: true, // Mặc định bỏ qua GPT để nhanh hơn
    });

    return {
      flagged: result.flagged,
      flagReason: result.flagReason,
      step: result.step,
      matchedWords: result.matchedWords,
    };
  }
}

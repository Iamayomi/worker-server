import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { FraudSignalRepository } from "@/infrastructure/database/fraud-signal/fraud-signal.repository";
import { FraudSignal } from "../entities/fraud-signal.entity";
import { FraudSignalType, FraudSeverity, FraudSignalStatus } from "@/common";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

const MONEY_REQUEST_PATTERNS = [
  /\b(?:pay|payment)\s+(?:to|required|upfront|before)\b/i,
  /\bfee\b/i,
  /\bregistration\s+fee\b/i,
  /\btraining\s+fee\b/i,
  /\bdeposit\b/i,
  /\bbuy\s+(?:your|an?)\s+(?:own\s+)?(?:kit|uniform|equipment)\b/i,
  /\bupfront\s+(?:payment|fee)\b/i,
  /\bpay\s+to\s+work\b/i,
  /\bstart(?:ing)?\s+capital\b/i,
  /\bwork\s+from\s+home\s+guaranteed\b/i,
  /\bearn\s+(?:money|cash|daily|weekly)\b/i,
  /\bquick\s+cash\b/i,
  /\bmake\s+\$\b/i,
  /\bpay\s+via\s+(?:crypto|bitcoin|usdt|gift\s+card|western\s+union|moneygram)\b/i,
  /\boff.platform|off.platform|outside\s+(?:the\s+)?platform\b/i,
  /\bwhatsapp|telegram|signal|email\s+me|contact\s+me\s+at\b/i,
  /\b(?:bank|account)\s+(?:details|info)\b/i,
];

const URGENCY_PATTERNS = [
  /\burgent(?:ly)?\b/i,
  /\basap\b/i,
  /\bimmediately\b/i,
  /\bright\s+now\b/i,
  /\bhurry\b/i,
  /\blimited\s+time\b/i,
  /\bexpires?\s+(?:today|soon)\b/i,
  /\bact\s+now\b/i,
  /\bdon['']?t\s+miss\b/i,
  /\blast\s+chance\b/i,
  /\bdeadline\s+(?:is|today)\b/i,
  /\bhiring\s+(?:now|immediately)\b/i,
];

const CONTACT_INFO_PATTERNS = [
  /\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/,
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/,
  /\b(?:whatsapp|telegram|signal)\s*[:-]?\s*[+]?\d[\d\s-]{8,}\b/i,
  /\b(?:skype|discord)\s*[:-]?\s*[A-Za-z0-9_.-]{3,}\b/i,
];

const SUSPICIOUS_LINK_PATTERNS = [
  /bit\.ly|tinyurl\.com|t\.co|goo\.gl|is\.gd|buff\.ly|ow\.ly|cutt\.ly|rebrand\.ly/i,
  /\.(?:xyz|top|buzz|club|work|icu|click|link|download|info|loan|racing|review|stream|trade|win|accountant|science|gdn)(?:\/|$)/i,
];

const PHISHING_PATTERNS = [
  /\bverify\s+your\s+(?:account|identity|email)\b/i,
  /\bconfirm\s+your\s+(?:password|credentials|login)\b/i,
  /\bupdate\s+your\s+(?:payment|billing)\s+(?:info|details)\b/i,
  /\bsecurity\s+alert\b/i,
  /\bunusual\s+activity\b/i,
  /\bclick\s+(?:here|link)\s+to\b/i,
  /\blogin\s+(?:here|now)\b/i,
];

export interface ScanMessageInput {
  messageId: string;
  senderId: string;
  senderEmail: string;
  body: string;
  conversationId: string;
}

export interface ScanMessageData {
  signalsFound: number;
  signalTypes: FraudSignalType[];
}

@Injectable()
export class ScanMessageUseCase {
  private readonly logger = new StructuredLogger(ScanMessageUseCase.name);

  constructor(private readonly fraudSignalRepo: FraudSignalRepository) {}

  async execute(
    data: ScanMessageInput,
  ): Promise<IApiResponse<ScanMessageData>> {
    try {
      if (!data.body?.trim()) {
        return ResponseBuilder.success(
          { signalsFound: 0, signalTypes: [] },
          "No content to scan",
        );
      }

      const signals = this.detectSignals(data.body, data.conversationId);
      if (signals.length === 0) {
        return ResponseBuilder.success(
          { signalsFound: 0, signalTypes: [] },
          "No safety signals detected",
        );
      }

      for (const signal of signals) {
        await this.recordSignal(data.senderId, data.senderEmail, signal);
      }

      this.logger.info("Chat safety scan completed", {
        messageId: data.messageId,
        senderId: data.senderId,
        conversationId: data.conversationId,
        signalsFound: signals.length,
        signalTypes: signals.map(s => s.type),
      });

      return ResponseBuilder.success(
        {
          signalsFound: signals.length,
          signalTypes: signals.map(s => s.type),
        },
        `Scan completed. ${signals.length} signal(s) detected.`,
      );
    } catch (error) {
      this.logger.error("Chat safety scan failed", error);
      return ResponseBuilder.internalError("Failed to scan message");
    }
  }

  private detectSignals(
    text: string,
    conversationId: string,
  ): Array<{
    type: FraudSignalType;
    severity: FraudSeverity;
    description: string;
    metadata: Record<string, unknown>;
  }> {
    const signals: Array<{
      type: FraudSignalType;
      severity: FraudSeverity;
      description: string;
      metadata: Record<string, unknown>;
    }> = [];

    for (const pattern of MONEY_REQUEST_PATTERNS) {
      if (pattern.test(text)) {
        signals.push({
          type: FraudSignalType.OFF_PLATFORM_PAYMENT,
          severity: FraudSeverity.CRITICAL,
          description: "Message requests off-platform payment or upfront fees",
          metadata: {
            conversationId,
            matchedPattern: pattern.source,
            snippet: this.getSnippet(text, pattern),
          },
        });
        break;
      }
    }

    for (const pattern of URGENCY_PATTERNS) {
      if (pattern.test(text)) {
        signals.push({
          type: FraudSignalType.URGENCY_PRESSURE,
          severity: FraudSeverity.HIGH,
          description: "Message uses urgency pressure tactics",
          metadata: {
            conversationId,
            matchedPattern: pattern.source,
            snippet: this.getSnippet(text, pattern),
          },
        });
        break;
      }
    }

    for (const pattern of CONTACT_INFO_PATTERNS) {
      if (pattern.test(text)) {
        signals.push({
          type: FraudSignalType.CONTACT_INFO_SHARING,
          severity: FraudSeverity.HIGH,
          description:
            "Message shares contact information (phone, email, chat IDs)",
          metadata: {
            conversationId,
            matchedPattern: pattern.source,
            snippet: this.getSnippet(text, pattern),
          },
        });
        break;
      }
    }

    for (const pattern of SUSPICIOUS_LINK_PATTERNS) {
      if (pattern.test(text)) {
        signals.push({
          type: FraudSignalType.SUSPICIOUS_LINKS,
          severity: FraudSeverity.MEDIUM,
          description:
            "Message contains suspicious URL shortener or uncommon TLD",
          metadata: {
            conversationId,
            matchedPattern: pattern.source,
            snippet: this.getSnippet(text, pattern),
          },
        });
        break;
      }
    }

    for (const pattern of PHISHING_PATTERNS) {
      if (pattern.test(text)) {
        signals.push({
          type: FraudSignalType.PHISHING_ATTEMPT,
          severity: FraudSeverity.CRITICAL,
          description: "Message contains potential phishing language",
          metadata: {
            conversationId,
            matchedPattern: pattern.source,
            snippet: this.getSnippet(text, pattern),
          },
        });
        break;
      }
    }

    return signals;
  }

  private getSnippet(text: string, pattern: RegExp): string {
    const match = text.match(pattern);
    if (!match) return "";
    const index = match.index ?? 0;
    const start = Math.max(0, index - 40);
    const end = Math.min(text.length, index + match[0].length + 40);
    return text.slice(start, end).trim();
  }

  private async recordSignal(
    userId: string,
    userEmail: string,
    signal: {
      type: FraudSignalType;
      severity: FraudSeverity;
      description: string;
      metadata: Record<string, unknown>;
    },
  ): Promise<void> {
    const existing = await this.fraudSignalRepo.findOpenByUserAndType(
      userId,
      signal.type,
    );

    if (existing) {
      const updated = existing.update({ status: FraudSignalStatus.OPEN });
      await this.fraudSignalRepo.save(updated);
      return;
    }

    const fraudSignal = FraudSignal.create({
      user_id: userId,
      user_email: userEmail,
      signal_type: signal.type,
      severity: signal.severity,
      status: FraudSignalStatus.OPEN,
      description: signal.description,
      metadata: signal.metadata,
    });

    await this.fraudSignalRepo.createFromDomain(fraudSignal);
  }
}

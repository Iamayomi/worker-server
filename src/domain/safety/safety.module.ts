import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import {
  UserReportEntity,
  UserBlockEntity,
  UserReportRepository,
  UserBlockRepository,
} from "@/infrastructure/database/safety";
import {
  AuditLogEntity,
  AuditLogRepository,
} from "@/infrastructure/database/audit";
import {
  ContentReportEntity,
  ContentReportRepository,
} from "@/infrastructure/database/content-report";
import {
  AccountLinkEntity,
  AccountLinkRepository,
} from "@/infrastructure/database/account-link";
import {
  FraudSignalEntity,
  FraudSignalRepository,
} from "@/infrastructure/database/fraud-signal";
import { PostRepository } from "@/infrastructure/database/content/post.repository";
import { PageRepository } from "@/infrastructure/database/content/page.repository";
import { MessageRepository } from "@/infrastructure/database/chat/message.repository";
import { CreateReportUseCase } from "./use-cases/create-report.usecase";
import { ListReportsUseCase } from "./use-cases/list-reports.usecase";
import { ReviewReportUseCase } from "./use-cases/review-report.usecase";
import { BlockUserUseCase } from "./use-cases/block-user.usecase";
import { UnblockUserUseCase } from "./use-cases/unblock-user.usecase";
import { ListBlockedUsersUseCase } from "./use-cases/list-blocked-users.usecase";
import { ListAllBlocksUseCase } from "./use-cases/list-all-blocks.usecase";
import { RemoveBlockUseCase } from "./use-cases/remove-block.usecase";
import { RecordAuditUseCase } from "./use-cases/record-audit.usecase";
import { ListAuditLogsUseCase } from "./use-cases/list-audit-logs.usecase";
import { CreateContentReportUseCase } from "./use-cases/create-content-report.usecase";
import { ListContentReportsUseCase } from "./use-cases/list-content-reports.usecase";
import { ReviewContentReportUseCase } from "./use-cases/review-content-report.usecase";
import { RecordAccountLinkUseCase } from "./use-cases/record-account-link.usecase";
import { DetectDuplicateAccountsUseCase } from "./use-cases/detect-duplicate-accounts.usecase";
import { MergeAccountsUseCase } from "./use-cases/merge-accounts.usecase";
import { RecordFraudSignalUseCase } from "./use-cases/record-fraud-signal.usecase";
import { ListFraudSignalsUseCase } from "./use-cases/list-fraud-signals.usecase";
import { ReviewFraudSignalUseCase } from "./use-cases/review-fraud-signal.usecase";
import { GetFraudRiskScoreUseCase } from "./use-cases/get-fraud-risk-score.usecase";

const useCases = [
  CreateReportUseCase,
  ListReportsUseCase,
  ReviewReportUseCase,
  BlockUserUseCase,
  UnblockUserUseCase,
  ListBlockedUsersUseCase,
  ListAllBlocksUseCase,
  RemoveBlockUseCase,
  RecordAuditUseCase,
  ListAuditLogsUseCase,
  CreateContentReportUseCase,
  ListContentReportsUseCase,
  ReviewContentReportUseCase,
  RecordAccountLinkUseCase,
  DetectDuplicateAccountsUseCase,
  MergeAccountsUseCase,
  RecordFraudSignalUseCase,
  ListFraudSignalsUseCase,
  ReviewFraudSignalUseCase,
  GetFraudRiskScoreUseCase,
];

@Module({
  imports: [
    InfrastructureModule,
    TypeOrmModule.forFeature([
      UserReportEntity,
      UserBlockEntity,
      AuditLogEntity,
      ContentReportEntity,
      AccountLinkEntity,
      FraudSignalEntity,
    ]),
  ],
  providers: [
    ...useCases,
    UserReportRepository,
    UserBlockRepository,
    AuditLogRepository,
    ContentReportRepository,
    AccountLinkRepository,
    FraudSignalRepository,
    PostRepository,
    PageRepository,
    MessageRepository,
  ],
  exports: [
    ...useCases,
    UserReportRepository,
    UserBlockRepository,
    AuditLogRepository,
    ContentReportRepository,
    AccountLinkRepository,
    FraudSignalRepository,
    PostRepository,
    PageRepository,
    MessageRepository,
  ],
})
export class SafetyModule {}

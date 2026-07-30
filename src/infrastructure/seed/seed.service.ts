import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { hash } from "bcryptjs";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { User } from "../database/user/user.entity";
import { TalentEntity } from "../database/talent/talent.entity";
import { ClientEntity } from "../database/client/client.entity";
import { JobEntity } from "../database/jobs/job.entity";
import { CommunityEntity } from "../database/community/community.entity";
import {
  CommunityMemberEntity,
  CommunityRole,
} from "../database/community/community-member.entity";
import { PostEntity } from "../database/community/post.entity";
import { CommentEntity } from "../database/community/comment.entity";
import {
  UserRole,
  AccountType,
  RegistrationStatus,
  UserStatus,
  JobStatus,
  Currency,
} from "../../common";

import {
  superAdminSeed,
  talentSeedData,
  clientSeedData,
  jobSeedData,
  communitySeedData,
} from "./data";

const DEFAULT_PASSWORD = "Password123!";

interface SeedResult {
  created: number;
  skipped: number;
}

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly configService: ConfigService,

    @InjectRepository(User)
    private readonly userRepo: Repository<User>,

    @InjectRepository(TalentEntity)
    private readonly talentRepo: Repository<TalentEntity>,

    @InjectRepository(ClientEntity)
    private readonly clientRepo: Repository<ClientEntity>,

    @InjectRepository(JobEntity)
    private readonly jobRepo: Repository<JobEntity>,

    @InjectRepository(CommunityEntity)
    private readonly communityRepo: Repository<CommunityEntity>,

    @InjectRepository(CommunityMemberEntity)
    private readonly memberRepo: Repository<CommunityMemberEntity>,

    @InjectRepository(PostEntity)
    private readonly postRepo: Repository<PostEntity>,

    @InjectRepository(CommentEntity)
    private readonly commentRepo: Repository<CommentEntity>,
  ) {}

  async seed(): Promise<void> {
    const passwordHash = await hash(DEFAULT_PASSWORD, 12);
    const result = { created: 0, skipped: 0 };

    this.logger.log("Starting database seed...");

    await this.seedSuperAdmin(passwordHash, result);
    await this.seedTalents(passwordHash, result);
    await this.seedClients(passwordHash, result);
    await this.seedJobs(result);
    await this.seedCommunity(result);

    this.logger.log(
      `Seed complete — ${result.created} created, ${result.skipped} skipped`,
    );
    this.logger.log(`Default password for all accounts: ${DEFAULT_PASSWORD}`);
  }

  private async seedSuperAdmin(
    passwordHash: string,
    result: SeedResult,
  ): Promise<void> {
    const email =
      this.configService.get<string>("SUPER_ADMIN_EMAIL") ||
      superAdminSeed.email;

    const existing = await this.userRepo.findOne({ where: { email } });
    if (existing) {
      result.skipped++;
      this.logger.verbose(`Super admin already exists: ${email}`);
      return;
    }

    await this.userRepo.save(
      this.userRepo.create({
        email,
        password_hash: passwordHash,
        account_type: AccountType.CLIENT,
        roles: [UserRole.SUPER_ADMIN],
        registration_status: RegistrationStatus.COMPLETED,
        status: UserStatus.ACTIVE,
      }),
    );

    result.created++;
    this.logger.log(`Super admin created: ${email}`);
  }

  private async seedTalents(
    passwordHash: string,
    result: SeedResult,
  ): Promise<void> {
    for (const t of talentSeedData) {
      const existing = await this.userRepo.findOne({
        where: { email: t.email },
      });
      if (existing) {
        result.skipped++;
        continue;
      }

      const userEntity = this.userRepo.create({
        email: t.email,
        password_hash: passwordHash,
        account_type: AccountType.TALENT,
        roles: [UserRole.TALENT],
        registration_status: RegistrationStatus.COMPLETED,
        status: UserStatus.ACTIVE,
      });
      const user = await this.userRepo.save(userEntity);

      await this.talentRepo.save(
        this.talentRepo.create({
          user_id: user.id,
          first_name: t.firstName,
          last_name: t.lastName,
          professional_title: t.professionalTitle,
          skills: t.skills,
          country: "Ghana",
        }),
      );

      result.created++;
      this.logger.log(`Talent created: ${t.email}`);
    }
  }

  private async seedClients(
    passwordHash: string,
    result: SeedResult,
  ): Promise<void> {
    for (const c of clientSeedData) {
      const existing = await this.userRepo.findOne({
        where: { email: c.email },
      });
      if (existing) {
        result.skipped++;
        continue;
      }

      const userEntity = this.userRepo.create({
        email: c.email,
        password_hash: passwordHash,
        account_type: AccountType.CLIENT,
        roles: [UserRole.CLIENT_OWNER],
        registration_status: RegistrationStatus.COMPLETED,
        status: UserStatus.ACTIVE,
      });
      const user = await this.userRepo.save(userEntity);

      await this.clientRepo.save(
        this.clientRepo.create({
          user_id: user.id,
          company_name: c.companyName,
          industry: c.industry,
          company_size: c.companySize,
          country: "Ghana",
          contact_first_name: "Kofi",
          contact_last_name: "Mensah",
        }),
      );

      result.created++;
      this.logger.log(`Client created: ${c.email}`);
    }
  }

  private async seedJobs(result: SeedResult): Promise<void> {
    const clientUsers = await this.userRepo.find({
      where: { account_type: AccountType.CLIENT },
    });
    if (!clientUsers.length) return;

    const firstClient = await this.clientRepo.findOne({
      where: { user_id: clientUsers[0].id },
    });
    if (!firstClient) return;

    const count = await this.jobRepo.count();
    if (count > 0) {
      result.skipped += jobSeedData.length;
      return;
    }

    for (const j of jobSeedData) {
      await this.jobRepo.save(
        this.jobRepo.create({
          client_id: firstClient.id,
          title: j.title,
          description: j.description,
          employment_type: j.employmentType,
          work_preference: j.workPreference,
          location: "Accra, Ghana",
          salary_min: j.salaryMin,
          salary_max: j.salaryMax,
          currency: Currency.USD,
          skills_required: j.skills,
          status: JobStatus.PUBLISHED,
          expires_at: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        }),
      );

      result.created++;
      this.logger.log(`Job created: ${j.title}`);
    }
  }

  private async seedCommunity(result: SeedResult): Promise<void> {
    const existing = await this.communityRepo.count();
    if (existing > 0) {
      result.skipped += communitySeedData.length;
      return;
    }

    const adminEmail =
      this.configService.get<string>("SUPER_ADMIN_EMAIL") ||
      superAdminSeed.email;
    const admin = await this.userRepo.findOne({ where: { email: adminEmail } });
    if (!admin) return;

    for (const c of communitySeedData) {
      const community = await this.communityRepo.save(
        this.communityRepo.create({
          createdBy: admin.id,
          name: c.name,
          description: c.description,
          isPublic: c.isPublic,
        }),
      );

      await this.memberRepo.save(
        this.memberRepo.create({
          communityId: community.id,
          userId: admin.id,
          role: CommunityRole.ADMIN,
        }),
      );

      result.created++;
      this.logger.log(`Community created: ${c.name}`);

      if (!c.posts) continue;

      for (const p of c.posts) {
        const post = await this.postRepo.save(
          this.postRepo.create({
            communityId: community.id,
            authorId: admin.id,
            title: p.title,
            content: p.content,
          }),
        );

        result.created++;
        this.logger.log(`Post created: ${p.title}`);

        if (!p.comments) continue;

        for (const cm of p.comments) {
          await this.commentRepo.save(
            this.commentRepo.create({
              postId: post.id,
              authorId: admin.id,
              content: cm.content,
            }),
          );

          result.created++;
        }

        this.logger.log(`  ${p.comments.length} comment(s) added`);
      }
    }
  }
}

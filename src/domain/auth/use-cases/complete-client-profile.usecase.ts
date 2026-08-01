import { Injectable } from "@nestjs/common";
import { AccountType, UserRole, VerificationStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { BusinessEmailUtil } from "@/common/utils/business-email.utils";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { MarkReferredProfileCompleteUseCase } from "@/domain/referral/use-cases/mark-referred-profile-complete.usecase";
import { ResponseBuilder, createBadRequestError } from "@/common/responses";
import { CompleteClientRegistrationDto } from "@/presentation/auth/dto";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  AuthMetadata,
  CompleteClientProfileData,
} from "../interface/auth.interface";

/**
 * CompleteClientProfileUseCase
 * Completes the client profile for a user who signed up via Google
 * Updates the partial profile seeded at sign-up, or creates one if missing
 */
@Injectable()
export class CompleteClientProfileUseCase {
  private readonly logger = new StructuredLogger(
    CompleteClientProfileUseCase.name,
  );

  constructor(
    private readonly userRepo: UserRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly markReferredProfileCompleteUseCase: MarkReferredProfileCompleteUseCase,
    private readonly businessEmailUtil: BusinessEmailUtil,
  ) {}

  async execute(
    dto: CompleteClientRegistrationDto,
    userId: string,
    payload?: AuthMetadata,
  ): Promise<IApiResponse<CompleteClientProfileData>> {
    try {
      const user = await this.userRepo.findByIdDomain(userId);
      if (!user) {
        return ResponseBuilder.error(createBadRequestError("User not found"));
      }

      if (user.account_type !== AccountType.CLIENT) {
        return ResponseBuilder.error(
          createBadRequestError(
            "Only client accounts can complete a client profile",
          ),
        );
      }

      const existing = await this.clientProfileRepo.findByUserId(user.id);
      let profile;

      if (existing) {
        profile = await this.clientProfileRepo.save(
          existing.update({
            company_name: dto.companyName,
            industry: dto.industry,
            company_size: dto.companySize,
            website: dto.website,
            country: dto.country ?? existing.country,
            company_description: dto.companyDescription,
            logo_url: dto.logoUrl,
            contact_first_name:
              dto.contactFirstName || existing.contact_first_name,
            contact_last_name:
              dto.contactLastName || existing.contact_last_name,
            phone: dto.phone ?? existing.phone,
          }),
        );
      } else {
        if (!dto.contactFirstName || !dto.contactLastName) {
          return ResponseBuilder.error(
            createBadRequestError(
              "Contact first and last name are required to complete your profile",
            ),
          );
        }
        profile = this.clientProfileRepo.toDomain(
          await this.clientProfileRepo.create({
            user_id: user.id,
            company_name: dto.companyName,
            industry: dto.industry,
            company_size: dto.companySize,
            website: dto.website,
            country: dto.country,
            company_description: dto.companyDescription,
            logo_url: dto.logoUrl,
            contact_first_name: dto.contactFirstName,
            contact_last_name: dto.contactLastName,
            phone: dto.phone,
            verification_status: this.businessEmailUtil.isBusinessEmail(
              user.email,
            )
              ? VerificationStatus.VERIFIED
              : VerificationStatus.PENDING,
          }),
        );
      }

      const updatedUser = await this.userRepo.save(
        user.update({
          terms_accepted: true,
          roles: [UserRole.USER],
        }),
      );

      await this.markReferredProfileCompleteUseCase.execute({
        userId: user.id,
      });

      this.logger.info("Client profile completed", {
        userId: user.id,
        email: user.email,
        ip_address: payload?.ip_address,
      });

      return ResponseBuilder.success(
        {
          user: updatedUser.toJSON(),
          profile: profile.toJSON(),
        },
        "Client profile completed successfully",
      );
    } catch (error) {
      this.logger.error("Client profile completion failed", error);
      return ResponseBuilder.internalError("Failed to complete client profile");
    }
  }
}

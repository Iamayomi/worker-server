import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { CommunityRole } from "@/infrastructure/database/community/community-member.entity";
import { DeleteCommunityData } from "../interfaces/community.interface";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  ResponseBuilder,
  createNotFoundError,
  createForbiddenError,
} from "@/common/responses";

interface DeleteCommunityInput {
  id: string;
  userId: string;
}

@Injectable()
export class DeleteCommunityUseCase {
  private readonly logger = new StructuredLogger(DeleteCommunityUseCase.name);

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(
    data: DeleteCommunityInput,
  ): Promise<IApiResponse<DeleteCommunityData>> {
    try {
      const entity = await this.communityRepo.findById(data.id);
      if (!entity)
        return ResponseBuilder.error(createNotFoundError("Community", "id"));

      const membership = await this.memberRepo.findByUserIdAndCommunityId(
        data.userId,
        data.id,
      );
      if (!membership || membership.role !== CommunityRole.ADMIN) {
        return ResponseBuilder.error(
          createForbiddenError("Only community admins can delete"),
        );
      }

      await this.communityRepo.delete(data.id);
      return ResponseBuilder.success(
        { success: true },
        "Community deleted successfully",
      );
    } catch (error) {
      this.logger.error("Failed to delete community", {
        error: error instanceof Error ? error.message : "Unknown error",
      });
      return ResponseBuilder.error("Failed to delete community");
    }
  }
}

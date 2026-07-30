import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { Community } from "../entities/community.entity";
import { CreateCommunityData } from "../interfaces/community.interface";
import { IApiResponse } from "@/common/interface/response.interface";
import { ResponseBuilder } from "@/common/responses";

interface CreateCommunityInput {
  createdBy: string;
  name: string;
  description?: string;
  coverImage?: string;
  isPublic?: boolean;
}

@Injectable()
export class CreateCommunityUseCase {
  private readonly logger = new StructuredLogger(CreateCommunityUseCase.name);

  constructor(private readonly communityRepo: CommunityRepository) {}

  async execute(
    data: CreateCommunityInput,
  ): Promise<IApiResponse<CreateCommunityData>> {
    try {
      const community = Community.create({
        created_by: data.createdBy,
        name: data.name,
        description: data.description,
        cover_image: data.coverImage,
        is_public: data.isPublic ?? true,
      });

      const comm = community.snapshot();

      const saved = await this.communityRepo.create(comm);

      return ResponseBuilder.success(
        { id: saved.id },
        "Community created successfully",
      );
    } catch (error) {
      this.logger.error("Failed to create community", {
        error: error instanceof Error ? error.message : "Unknown error",
      });
      return ResponseBuilder.error("Failed to create community");
    }
  }
}

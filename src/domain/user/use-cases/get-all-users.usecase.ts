import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { GetUsersQueryDto } from "@/presentation/admin/dto/admin.dto";
import { GetAllUsersData } from "../interface/user.interface";

@Injectable()
export class GetAllUsersUseCase {
  private readonly logger = new StructuredLogger(GetAllUsersUseCase.name);

  constructor(private readonly userRepo: UserRepository) {}

  async execute(
    query: GetUsersQueryDto,
  ): Promise<IApiResponse<GetAllUsersData>> {
    try {
      const page = query.page || 1;
      const limit = Math.min(query.limit || 20, 100);

      const filters: any = {};
      if (query.search) {
        filters.email = query.search;
      }

      const { users, total } = await this.userRepo.findAllPaginated(
        filters,
        page,
        limit,
      );

      return ResponseBuilder.success(
        {
          users,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            hasNext: page < Math.ceil(total / limit),
            hasPrevious: page > 1,
          },
        },
        "Users retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get all users failed", error);
      return ResponseBuilder.internalError("Failed to retrieve users");
    }
  }
}

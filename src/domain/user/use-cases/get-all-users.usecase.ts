import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ResponseBuilder } from "@/common/responses";
import { USER_REPOSITORY } from "@/infrastructure/database/database.module";
import { IApiResponse } from "@/common/interface/response.interface";
import { GetUsersQueryDto } from "@/presentation/admin/dto/admin.dto";
import { GetAllUsersData } from "../interface/user.interface";

@Injectable()
export class GetAllUsersUseCase {
  private readonly logger = new StructuredLogger(GetAllUsersUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: UserRepository,
  ) {}

  async execute(query: GetUsersQueryDto): Promise<IApiResponse<GetAllUsersData>> {
    try {
      const page = query.page || 1;
      const limit = Math.min(query.limit || 20, 100);

      const users = await (this.userRepo as any).repository?.find({
        where: query.search
          ? [
              { email: query.search },
            ]
          : {},
        order: { created_at: "DESC" },
        skip: (page - 1) * limit,
        take: limit,
      });

      const total = (await (this.userRepo as any).repository?.count()) || 0;

      const userList =
        users?.map((u: any) => ({
          id: u.id,
          email: u.email,
          status: u.status,
          roles: u.roles,
          email_verified: u.email_verified,
          created_at: u.created_at,
        })) || [];

      return ResponseBuilder.success(
        {
          users: userList,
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

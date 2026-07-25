import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { IUserRepository } from "../interface/user.repository.interface";
import { ResponseBuilder } from "@/common/responses";
import { USER_REPOSITORY } from "@/infrastructure/database/database.module";

@Injectable()
export class GetAllUsersUseCase {
  private readonly logger = new StructuredLogger(GetAllUsersUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: IUserRepository,
  ) {}

  async execute(query: { page?: number; limit?: number; search?: string }) {
    try {
      const page = query.page || 1;
      const limit = Math.min(query.limit || 20, 100);

      const users = await (this.userRepo as any).repository?.find({
        where: query.search
          ? [
              { email: query.search },
              { full_name: query.search },
              { username: query.search },
            ]
          : {},
        order: { created_at: "DESC" },
        skip: (page - 1) * limit,
        take: limit,
      });

      const total = await (this.userRepo as any).repository?.count() || 0;

      const userList = users?.map((u: any) => ({
        id: u.id,
        email: u.email,
        full_name: u.full_name,
        username: u.username,
        status: u.status,
        roles: u.roles,
        is_email_verified: u.is_email_verified,
        provider: u.provider,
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
      this.logger.error("Get all users failed", error instanceof Error ? error : new Error(String(error)));
      return ResponseBuilder.internalError("Failed to retrieve users");
    }
  }
}

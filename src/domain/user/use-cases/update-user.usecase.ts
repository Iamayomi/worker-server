import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { UpdateUserAdminDto } from "@/presentation/user/dto/user.dto";
import { UserData, UserProps } from "../interface/user.interface";

@Injectable()
export class UpdateUserUseCase {
  private readonly logger = new StructuredLogger(UpdateUserUseCase.name);

  constructor(private readonly userRepo: UserRepository) {}

  async execute(
    data: UpdateUserAdminDto,
  ): Promise<IApiResponse<{ user: UserData }>> {
    try {
      const user = await this.userRepo.findByIdDomain(data.id ?? "");
      if (!user) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }

      const patch: Partial<UserProps> = {};
      if (data.roles !== undefined) patch.roles = data.roles;
      if (data.status !== undefined) patch.status = data.status;

      if (Object.keys(patch).length === 0) {
        return ResponseBuilder.error("Nothing to update");
      }

      const updated = await this.userRepo.save(user.update(patch));

      this.logger.info("User updated", {
        userId: data.id,
        fields: Object.keys(patch),
      });

      return ResponseBuilder.success(
        { user: updated.toJSON() },
        "User updated successfully",
      );
    } catch (error) {
      this.logger.error("Update user failed", error);
      return ResponseBuilder.internalError("Failed to update user");
    }
  }
}

import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { AccountType, UserRole, UserStatus } from "@/common";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  SearchPeopleData,
  SearchPeopleItemData,
} from "../interface/chat.interface";

const SEARCH_LIMIT = 10;

@Injectable()
export class SearchPeopleUseCase {
  private readonly logger = new StructuredLogger(SearchPeopleUseCase.name);

  constructor(
    private readonly userRepo: UserRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
  ) {}

  async execute(data: {
    userId: string;
    query: string;
  }): Promise<IApiResponse<SearchPeopleData>> {
    try {
      const caller = await this.userRepo.findByIdDomain(data.userId);
      if (!caller) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }

      const query = data.query.trim();
      if (!query) {
        return ResponseBuilder.success({ items: [] });
      }

      const isAdmin =
        caller.account_type === AccountType.ADMIN ||
        caller.roles.includes(UserRole.SUPER_ADMIN) ||
        caller.roles.includes(UserRole.ADMIN);

      let targetTypes: AccountType[];
      if (caller.account_type === AccountType.CLIENT) {
        targetTypes = [AccountType.TALENT];
      } else if (caller.account_type === AccountType.TALENT) {
        targetTypes = [AccountType.CLIENT];
      } else if (isAdmin) {
        targetTypes = [AccountType.TALENT];
      } else {
        return ResponseBuilder.error(
          createPermissionDeniedError("You cannot search people"),
        );
      }

      const results = new Map<string, SearchPeopleItemData>();

      const byEmail = await this.userRepo.searchByEmail(
        query,
        targetTypes,
        caller.id,
        SEARCH_LIMIT,
      );
      for (const user of byEmail) {
        results.set(user.id, {
          userId: user.id,
          email: user.email,
          name: user.email,
          avatarUrl: user.toJSON().avatarUrl,
          accountType: user.account_type,
        });
      }

      if (targetTypes.includes(AccountType.TALENT)) {
        const talents = await this.talentProfileRepo.searchByName(
          query,
          SEARCH_LIMIT,
        );
        for (const talent of talents) {
          if (talent.user_id === caller.id) continue;
          const user = await this.userRepo.findByIdDomain(talent.user_id);
          if (!user || user.status !== UserStatus.ACTIVE) continue;
          const name = `${talent.first_name} ${talent.last_name}`.trim();
          results.set(user.id, {
            userId: user.id,
            email: user.email,
            name: name || user.email,
            avatarUrl: talent.snapshot().avatar_url ?? user.toJSON().avatarUrl,
            accountType: user.account_type,
          });
        }
      }

      if (targetTypes.includes(AccountType.CLIENT)) {
        const clients = await this.clientProfileRepo.searchByCompanyName(
          query,
          SEARCH_LIMIT,
        );
        for (const client of clients) {
          if (client.user_id === caller.id) continue;
          const user = await this.userRepo.findByIdDomain(client.user_id);
          if (!user || user.status !== UserStatus.ACTIVE) continue;
          results.set(user.id, {
            userId: user.id,
            email: user.email,
            name: client.company_name || user.email,
            avatarUrl: client.logo_url ?? user.toJSON().avatarUrl,
            accountType: user.account_type,
          });
        }
      }

      return ResponseBuilder.success({
        items: [...results.values()].slice(0, SEARCH_LIMIT),
      });
    } catch (error) {
      this.logger.error("People search failed", error);
      return ResponseBuilder.internalError("Failed to search people");
    }
  }
}

import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { AccountType, UserRole, UserStatus } from "@/common";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { OnlineUserService } from "@/infrastructure/cache/online-user.service";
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
    private readonly onlineUserService: OnlineUserService,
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
        targetTypes = [AccountType.TALENT, AccountType.CLIENT];
      } else {
        return ResponseBuilder.error(
          createPermissionDeniedError("You cannot search people"),
        );
      }

      const results = new Map<string, SearchPeopleItemData>();

      if (targetTypes.includes(AccountType.TALENT)) {
        const talents = await this.talentProfileRepo.searchByName(
          query,
          SEARCH_LIMIT,
        );
        const talentUserIds = talents
          .map(t => t.user_id)
          .filter(id => id !== caller.id);
        const users = await this.userRepo.findByIdsDomain(talentUserIds);
        const userById = new Map(users.map(u => [u.id, u]));
        for (const talent of talents) {
          if (talent.user_id === caller.id) continue;
          const user = userById.get(talent.user_id);
          if (!user || user.status !== UserStatus.ACTIVE) continue;
          const name = `${talent.first_name} ${talent.last_name}`.trim();
          results.set(user.id, {
            userId: user.id,
            name: name || user.email,
            email: isAdmin ? user.email : undefined,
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
        const clientUserIds = clients
          .map(c => c.user_id)
          .filter(id => id !== caller.id);
        const users = await this.userRepo.findByIdsDomain(clientUserIds);
        const userById = new Map(users.map(u => [u.id, u]));
        for (const client of clients) {
          if (client.user_id === caller.id) continue;
          const user = userById.get(client.user_id);
          if (!user || user.status !== UserStatus.ACTIVE) continue;
          results.set(user.id, {
            userId: user.id,
            name: client.company_name || user.email,
            email: isAdmin ? user.email : undefined,
            avatarUrl: client.logo_url ?? user.toJSON().avatarUrl,
            accountType: user.account_type,
          });
        }
      }

      if (isAdmin && results.size < SEARCH_LIMIT) {
        const byEmail = await this.userRepo.searchByEmail(
          query,
          SEARCH_LIMIT,
          caller.id,
        );
        const candidates = byEmail.filter(
          user => user.status === UserStatus.ACTIVE,
        );
        const [talentProfiles, clientProfiles] = await Promise.all([
          this.talentProfileRepo.findByUserIds(
            candidates
              .filter(c => c.account_type === AccountType.TALENT)
              .map(c => c.id),
          ),
          this.clientProfileRepo.findByUserIds(
            candidates
              .filter(c => c.account_type === AccountType.CLIENT)
              .map(c => c.id),
          ),
        ]);
        const talentByUser = new Map(talentProfiles.map(p => [p.user_id, p]));
        const clientByUser = new Map(clientProfiles.map(p => [p.user_id, p]));
        for (const user of candidates) {
          if (results.has(user.id)) continue;
          let name = user.email;
          let avatarUrl = user.toJSON().avatarUrl;
          const talent = talentByUser.get(user.id);
          if (user.account_type === AccountType.TALENT && talent) {
            name =
              `${talent.first_name} ${talent.last_name}`.trim() || user.email;
            avatarUrl = talent.snapshot().avatar_url ?? avatarUrl;
          } else {
            const client = clientByUser.get(user.id);
            if (user.account_type === AccountType.CLIENT && client) {
              name = client.company_name || user.email;
              avatarUrl = client.logo_url ?? avatarUrl;
            }
          }
          results.set(user.id, {
            userId: user.id,
            name,
            email: user.email,
            avatarUrl,
            accountType: user.account_type,
          });
        }
      }

      const onlineMap = await this.onlineUserService.getOnlineUsers([
        ...results.keys(),
      ]);

      return ResponseBuilder.success({
        items: [...results.values()]
          .map(item => ({
            ...item,
            isOnline: onlineMap.get(item.userId) ?? false,
          }))
          .slice(0, SEARCH_LIMIT),
      });
    } catch (error) {
      this.logger.error("People search failed", error);
      return ResponseBuilder.internalError("Failed to search people");
    }
  }
}

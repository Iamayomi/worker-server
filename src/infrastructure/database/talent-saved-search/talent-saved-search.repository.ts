import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { IsNull, Repository } from "typeorm";
import { TalentSavedSearch } from "./talent-saved-search.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class TalentSavedSearchRepository extends TypeOrmBaseRepository<TalentSavedSearch> {
  constructor(
    @InjectRepository(TalentSavedSearch)
    private readonly savedSearchRepo: Repository<TalentSavedSearch>,
  ) {
    super(savedSearchRepo);
  }

  async findByUserId(userId: string): Promise<TalentSavedSearch[]> {
    return this.savedSearchRepo.find({
      where: { user_id: userId },
      order: { created_at: "DESC" },
    });
  }

  async findByIdForUser(
    id: string,
    userId: string,
  ): Promise<TalentSavedSearch | null> {
    return this.savedSearchRepo.findOne({
      where: { id, user_id: userId },
    });
  }

  /**
   * Candidate searches for new-profile matching. Bounded for safety; skill
   * overlap is evaluated in JS to avoid driver pitfalls with the `?|`
   * operator and bound array parameters.
   */
  async findCandidatesForMatching(limit = 500): Promise<TalentSavedSearch[]> {
    return this.savedSearchRepo.find({
      where: { deleted_at: IsNull() },
      order: { created_at: "DESC" },
      take: limit,
    });
  }

  async touchLastRun(id: string): Promise<void> {
    await this.savedSearchRepo.update(id, { last_run_at: new Date() });
  }
}

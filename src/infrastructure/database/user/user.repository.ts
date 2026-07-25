import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { User } from "./user.entity";
import { IUserRepository } from "@/domain/user/interface/user.repository.interface";
import { CreateUserInput, UpdateUserInput } from "@/domain/user/interface/user.interface";
import { User as DomainUser } from "@/domain/user/entities/user.entity";
import { UserStatus, UserRole } from "@/common";

@Injectable()
export class UserRepository implements IUserRepository {
  constructor(
    @InjectRepository(User)
    private readonly repository: Repository<User>,
  ) {}

  async findById(id: string): Promise<DomainUser | null> {
    const entity = await this.repository.findOne({ where: { id } });
    return entity ? this.toDomain(entity) : null;
  }

  async findByEmail(email: string): Promise<DomainUser | null> {
    const entity = await this.repository.findOne({ where: { email } });
    return entity ? this.toDomain(entity) : null;
  }

  async findByUsername(username: string): Promise<DomainUser | null> {
    const entity = await this.repository.findOne({ where: { username } });
    return entity ? this.toDomain(entity) : null;
  }

  async create(input: CreateUserInput, passwordHash?: string): Promise<DomainUser> {
    const entity = this.repository.create({
      email: input.email,
      full_name: input.full_name,
      username: input.username,
      phone: input.phone,
      password_hash: passwordHash,
      provider: input.provider,
      provider_id: input.provider_id,
      roles: input.roles || [UserRole.USER],
      status: UserStatus.PENDING_VERIFICATION,
      is_email_verified: false,
      language: "en",
    });
    const saved = await this.repository.save(entity);
    return this.toDomain(saved);
  }

  async update(id: string, input: UpdateUserInput): Promise<DomainUser> {
    await this.repository.update(id, input);
    const entity = await this.repository.findOne({ where: { id } });
    if (!entity) throw new Error("User not found after update");
    return this.toDomain(entity);
  }

  async save(user: DomainUser): Promise<DomainUser> {
    const props = user.snapshot();
    const entity = await this.repository.findOne({ where: { id: props.id! } });
    if (!entity) throw new Error("User not found");
    Object.assign(entity, {
      email: props.email,
      full_name: props.full_name,
      username: props.username,
      phone: props.phone,
      password_hash: props.password_hash,
      is_email_verified: props.is_email_verified,
      status: props.status,
      roles: props.roles,
      avatar_url: props.avatar_url,
      provider: props.provider,
      provider_id: props.provider_id,
      language: props.language,
      last_login_at: props.last_login_at,
    });
    const saved = await this.repository.save(entity);
    return this.toDomain(saved);
  }

  async delete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }

  async existsByEmail(email: string): Promise<boolean> {
    return this.repository.exists({ where: { email } });
  }

  async existsByUsername(username: string): Promise<boolean> {
    return this.repository.exists({ where: { username } });
  }

  private toDomain(entity: User): DomainUser {
    return DomainUser.fromPersistence({
      id: entity.id,
      email: entity.email,
      full_name: entity.full_name,
      username: entity.username,
      phone: entity.phone,
      password_hash: entity.password_hash,
      is_email_verified: entity.is_email_verified,
      status: entity.status as UserStatus,
      roles: (entity.roles as UserRole[]) || [UserRole.USER],
      avatar_url: entity.avatar_url,
      provider: entity.provider,
      provider_id: entity.provider_id,
      language: entity.language,
      last_login_at: entity.last_login_at,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}

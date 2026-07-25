import { User } from "../entities/user.entity";
import { CreateUserInput, UpdateUserInput } from "./user.interface";

export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByUsername(username: string): Promise<User | null>;
  create(input: CreateUserInput, passwordHash?: string): Promise<User>;
  update(id: string, input: UpdateUserInput): Promise<User>;
  save(user: User): Promise<User>;
  delete(id: string): Promise<void>;
  existsByEmail(email: string): Promise<boolean>;
  existsByUsername(username: string): Promise<boolean>;
}

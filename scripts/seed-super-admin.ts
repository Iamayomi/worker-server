import "reflect-metadata";
import { hash } from "bcryptjs";
import { DataSource } from "typeorm";
import { dataSourceOptions } from "../src/infrastructure/database/database.config";
import { User } from "../src/infrastructure/database/user/user.entity";
import { UserRole, AccountType, UserStatus } from "../src/common";
import { RolesUtil } from "../src/common/utils/roles.util";

async function seedSuperAdmin() {
  const email = process.env.SUPER_ADMIN_EMAIL;
  const password = process.env.SUPER_ADMIN_PASSWORD;

  const rolesUtil = new RolesUtil();

  if (!email || !password) {
    console.error("SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD must be set");
    process.exit(1);
  }

  const dataSource = new DataSource(dataSourceOptions);

  try {
    await dataSource.initialize();
    const userRepo = dataSource.getRepository(User);

    const existing = await userRepo.findOne({ where: { email } });
    if (existing) {
      const targetRoles = rolesUtil.buildDefaultRoles([UserRole.SUPER_ADMIN]);
      const needsRepair =
        existing.account_type !== AccountType.ADMIN ||
        JSON.stringify(existing.roles) !== JSON.stringify(targetRoles) ||
        !existing.email_verified ||
        existing.status !== UserStatus.ACTIVE;
      if (needsRepair) {
        existing.account_type = AccountType.ADMIN;
        existing.roles = targetRoles;
        existing.email_verified = true;
        existing.status = UserStatus.ACTIVE;
        await userRepo.save(existing);
        console.log(`Super admin updated: ${email}`);
        return;
      }
      console.log(`Super admin already exists: ${email}`);
      return;
    }

    const passwordHash = await hash(password, 12);

    const admin = userRepo.create({
      email,
      password_hash: passwordHash,
      account_type: AccountType.ADMIN,
      roles: rolesUtil.buildDefaultRoles([UserRole.SUPER_ADMIN]),
      email_verified: true,
      status: UserStatus.ACTIVE,
    });

    await userRepo.save(admin);
    console.log(`Super admin created: ${email}`);
  } finally {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

seedSuperAdmin().catch((error) => {
  console.error("Failed to seed super admin:", error);
  process.exit(1);
});

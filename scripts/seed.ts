import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { ConfigModule } from "@nestjs/config";
import { Module } from "@nestjs/common";
import { DatabaseModule } from "../src/infrastructure/database/database.module";
import { SeedModule } from "../src/infrastructure/seed/seed.module";
import { SeedService } from "../src/infrastructure/seed/seed.service";
import { configurationFactory } from "../src/config";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configurationFactory],
      envFilePath: [".env.local", ".env"],
      validationOptions: {
        allowUnknown: true,
        abortEarly: false,
      },
    }),
    DatabaseModule,
    SeedModule,
  ],
})
class SeedRunnerModule {}

async function seed() {
  const app = await NestFactory.createApplicationContext(SeedRunnerModule);
  const seedService = app.get(SeedService);
  if (process.argv.includes("--email-templates")) {
    await seedService.seedEmailTemplatesOnly();
  } else {
    await seedService.seed();
  }
  await app.close();
}

seed().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});

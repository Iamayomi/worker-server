import { Controller, Get, HttpCode, HttpStatus } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiResponse } from "@nestjs/swagger";
import { Public } from "@/common/decorators/auth.decorator";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource } from "typeorm";

@ApiTags("Health")
@Controller("health")
@Public()
export class HealthController {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Health check",
    description:
      "Returns the health status of the application and its dependencies.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Application is healthy",
  })
  @ApiResponse({
    status: HttpStatus.SERVICE_UNAVAILABLE,
    description: "Application is unhealthy",
  })
  async check() {
    let database = "healthy";
    let dbError: string | undefined;

    try {
      await this.dataSource.query("SELECT 1");
    } catch (error) {
      database = "unhealthy";
      dbError = error instanceof Error ? error.message : "Unknown error";
    }

    const healthy = database === "healthy";

    return {
      status: healthy ? "healthy" : "unhealthy",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      checks: {
        database: { status: database, ...(dbError ? { error: dbError } : {}) },
      },
    };
  }
}

import { ApiPropertyOptional } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import {
  IsArray,
  IsEnum,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from "class-validator";
import { SortDirection } from "./sort-options.dto";
import { UserStatus, UserRole } from "@/common";

/**
 * Standard Find Many DTO
 * Base DTO for list/search endpoints with pagination, filtering, and sorting
 */
export class FindManyDto {
  @ApiPropertyOptional({
    description: "Page number for pagination",
    example: 1,
    minimum: 1,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: "Number of items per page",
    example: 10,
    minimum: 1,
    maximum: 100,
    default: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({
    description: "Search query string",
    example: "emergency",
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: "Sort field",
    example: "createdAt",
  })
  @IsOptional()
  @IsString()
  sort_by?: string;

  @ApiPropertyOptional({
    description: "Sort direction",
    enum: SortDirection,
    example: SortDirection.DESC,
    default: SortDirection.DESC,
  })
  @IsOptional()
  @IsEnum(SortDirection)
  sort_order?: SortDirection = SortDirection.DESC;

  @ApiPropertyOptional({
    description: "Fields to include in response",
    example: ["id", "name", "email"],
    isArray: true,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => {
    if (typeof value === "string") {
      return value.split(",").map(field => field.trim());
    }
    return value;
  })
  fields?: string[];

  @ApiPropertyOptional({
    description: "Additional filters as key-value pairs",
    example: { status: UserStatus.ACTIVE, role: UserRole.USER },
  })
  @IsOptional()
  @IsObject()
  filters?: Record<string, unknown>;

  /**
   * Get skip value for database queries
   */
  getSkip(): number {
    return ((this.page || 1) - 1) * (this.limit || 10);
  }

  /**
   * Get take/limit value for database queries
   */
  getTake(): number {
    return this.limit || 10;
  }

  /**
   * Get sort object for database queries
   */
  getSort(): Record<string, 1 | -1> {
    if (!this.sort_by) {
      return { createdAt: -1 };
    }
    return { [this.sort_by]: this.sort_order === "asc" ? 1 : -1 };
  }

  /**
   * Get MongoDB find options
   */
  getMongoOptions() {
    return {
      skip: this.getSkip(),
      limit: this.getTake(),
      sort: this.getSort(),
      ...(this.fields && { projection: this.getProjection() }),
    };
  }

  /**
   * Get field projection for MongoDB
   */
  getProjection(): Record<string, 1> {
    if (!this.fields?.length) {
      return {};
    }
    return this.fields.reduce(
      (proj, field) => {
        proj[field] = 1;
        return proj;
      },
      {} as Record<string, 1>,
    );
  }

  /**
   * Get TypeORM find options
   */
  getTypeOrmOptions() {
    return {
      skip: this.getSkip(),
      take: this.getTake(),
      order: this.getTypeOrmSort(),
      ...(this.fields && { select: this.fields }),
    };
  }

  /**
   * Get sort object for TypeORM
   */
  getTypeOrmSort(): Record<string, "ASC" | "DESC"> {
    if (!this.sort_by) {
      return { createdAt: "DESC" };
    }
    return { [this.sort_by]: this.sort_order === "asc" ? "ASC" : "DESC" };
  }
}

/**
 * Date Range Filter DTO
 */
export class DateRangeDto {
  @ApiPropertyOptional({
    description: "Start date (ISO string)",
    example: "2024-01-01T00:00:00Z",
  })
  @IsOptional()
  @IsString()
  from?: string;

  @ApiPropertyOptional({
    description: "End date (ISO string)",
    example: "2024-12-31T23:59:59Z",
  })
  @IsOptional()
  @IsString()
  to?: string;
}

/**
 * Advanced Find Many DTO with date ranges
 */
export class AdvancedFindManyDto extends FindManyDto {
  @ApiPropertyOptional({
    description: "Date range filter",
    type: DateRangeDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => DateRangeDto)
  date_range?: DateRangeDto;

  @ApiPropertyOptional({
    description: "Include deleted records",
    example: false,
    default: false,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === "string") {
      return value.toLowerCase() === "true";
    }
    return Boolean(value);
  })
  include_deleted?: boolean = false;

  @ApiPropertyOptional({
    description: "Include related entities",
    example: ["profile", "settings"],
    isArray: true,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => {
    if (typeof value === "string") {
      return value.split(",").map(rel => rel.trim());
    }
    return value;
  })
  include?: string[];

  /**
   * Build MongoDB filter query
   */
  buildMongoFilter(): Record<string, unknown> {
    const filter: Record<string, unknown> = {};

    // Add custom filters
    if (this.filters) {
      Object.assign(filter, this.filters);
    }

    // Add search filter
    if (this.search) {
      filter.$or = [
        { name: { $regex: this.search, $options: "i" } },
        { description: { $regex: this.search, $options: "i" } },
        { email: { $regex: this.search, $options: "i" } },
      ];
    }

    // Add date range filter
    if (this.date_range) {
      const dateFilter: Record<string, unknown> = {};
      if (this.date_range.from) {
        dateFilter.$gte = new Date(this.date_range.from);
      }
      if (this.date_range.to) {
        dateFilter.$lte = new Date(this.date_range.to);
      }
      if (Object.keys(dateFilter).length > 0) {
        filter.createdAt = dateFilter;
      }
    }

    // Add soft delete filter
    if (!this.include_deleted) {
      filter.deletedAt = { $exists: false };
    }

    return filter;
  }

  /**
   * Build TypeORM where clause
   */
  buildTypeOrmWhere(): Record<string, unknown> {
    const where: Record<string, unknown> = {};

    // Add custom filters
    if (this.filters) {
      Object.assign(where, this.filters);
    }

    // Add date range filter
    if (this.date_range) {
      const dateConditions: unknown[] = [];
      if (this.date_range.from) {
        dateConditions.push({
          createdAt: { $gte: new Date(this.date_range.from) },
        });
      }
      if (this.date_range.to) {
        dateConditions.push({
          createdAt: { $lte: new Date(this.date_range.to) },
        });
      }
      if (dateConditions.length > 0) {
        where.$and = dateConditions;
      }
    }

    // Add soft delete filter
    if (!this.include_deleted) {
      where.deletedAt = null;
    }

    return where;
  }
}

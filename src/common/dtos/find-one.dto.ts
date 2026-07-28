import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsArray, IsOptional, IsString, IsUUID } from "class-validator";
import { UserStatus } from "@/common";

/**
 * Standard Find One DTO
 * Base DTO for single resource retrieval endpoints
 */
export class FindOneDto {
  @ApiProperty({
    description: "Resource identifier (UUID or string)",
    example: "123e4567-e89b-12d3-a456-426614174000",
  })
  @IsString()
  id: string;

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
    description: "Include related entities",
    example: ["profile", "settings", "roles"],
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
  includeDeleted?: boolean = false;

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
   * Get MongoDB find options
   */
  getMongoOptions() {
    return {
      ...(this.fields && { projection: this.getProjection() }),
    };
  }

  /**
   * Get TypeORM find options
   */
  getTypeOrmOptions() {
    return {
      ...(this.fields && { select: this.fields }),
      ...(this.include && { relations: this.include }),
      withDeleted: this.includeDeleted,
    };
  }

  /**
   * Build MongoDB filter query
   */
  buildMongoFilter(): Record<string, unknown> {
    const filter: Record<string, unknown> = { _id: this.id };

    // Add soft delete filter
    if (!this.includeDeleted) {
      filter.deletedAt = { $exists: false };
    }

    return filter;
  }
}

/**
 * Find One by UUID DTO
 * Specifically for UUID-based resources
 */
export class FindOneByUuidDto extends FindOneDto {
  @ApiProperty({
    description: "Resource UUID",
    example: "123e4567-e89b-12d3-a456-426614174000",
    format: "uuid",
  })
  @IsUUID(4)
  id!: string;
}

/**
 * Find One by Slug DTO
 * For resources identified by slug
 */
export class FindOneBySlugDto {
  @ApiProperty({
    description: "Resource slug",
    example: "emergency-response-team",
  })
  @IsString()
  slug: string;

  @ApiPropertyOptional({
    description: "Fields to include in response",
    example: ["id", "name", "description"],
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
    description: "Include related entities",
    example: ["members", "equipment"],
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
}

/**
 * Find One with Meta DTO
 * Includes additional metadata options
 */
export class FindOneWithMetaDto extends FindOneDto {
  @ApiPropertyOptional({
    description: "Include creation and modification timestamps",
    example: true,
    default: false,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === "string") {
      return value.toLowerCase() === "true";
    }
    return Boolean(value);
  })
  includeTimestamps?: boolean = false;

  @ApiPropertyOptional({
    description: "Include audit information (created by, updated by)",
    example: true,
    default: false,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === "string") {
      return value.toLowerCase() === "true";
    }
    return Boolean(value);
  })
  includeAudit?: boolean = false;

  @ApiPropertyOptional({
    description: "Include version information",
    example: true,
    default: false,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === "string") {
      return value.toLowerCase() === "true";
    }
    return Boolean(value);
  })
  includeVersion?: boolean = false;

  /**
   * Get enhanced MongoDB options with metadata
   */
  getEnhancedMongoOptions() {
    const options = this.getMongoOptions();

    if (this.includeTimestamps) {
      options.projection = {
        ...options.projection,
        createdAt: 1,
        updatedAt: 1,
      };
    }

    if (this.includeAudit) {
      options.projection = {
        ...options.projection,
        createdBy: 1,
        updatedBy: 1,
      };
    }

    if (this.includeVersion) {
      options.projection = {
        ...options.projection,
        version: 1,
        __v: 1,
      };
    }

    return options;
  }

  /**
   * Get enhanced TypeORM options with metadata
   */
  getEnhancedTypeOrmOptions() {
    const options = this.getTypeOrmOptions();

    if (this.includeTimestamps || this.includeAudit || this.includeVersion) {
      const additionalFields = [];

      if (this.includeTimestamps) {
        additionalFields.push("createdAt", "updatedAt");
      }

      if (this.includeAudit) {
        additionalFields.push("createdBy", "updatedBy");
      }

      if (this.includeVersion) {
        additionalFields.push("version");
      }

      options.select = options.select
        ? [...options.select, ...additionalFields]
        : additionalFields;
    }

    return options;
  }
}

/**
 * Conditional Find One DTO
 * For conditional resource retrieval
 */
export class ConditionalFindOneDto extends FindOneDto {
  @ApiPropertyOptional({
    description: "Only return if resource matches condition",
    example: { status: UserStatus.ACTIVE },
  })
  @IsOptional()
  conditions?: Record<string, unknown>;

  @ApiPropertyOptional({
    description: "Return default value if not found",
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
  allowDefault?: boolean = false;

  /**
   * Build conditional MongoDB filter
   */
  buildConditionalMongoFilter(): Record<string, unknown> {
    const filter = this.buildMongoFilter();

    if (this.conditions) {
      Object.assign(filter, this.conditions);
    }

    return filter;
  }
}

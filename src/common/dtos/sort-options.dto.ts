import { ApiPropertyOptional } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import {
  IsArray,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from "class-validator";

/**
 * Sort Direction Enum
 */
export enum SortDirection {
  ASC = "asc",
  DESC = "desc",
}

/**
 * Single Sort Option
 */
export class SortOption {
  @ApiPropertyOptional({
    description: "Field name to sort by",
    example: "createdAt",
  })
  @IsString()
  field: string;

  @ApiPropertyOptional({
    description: "Sort direction",
    enum: SortDirection,
    example: SortDirection.DESC,
    default: SortDirection.DESC,
  })
  @IsEnum(SortDirection)
  direction: SortDirection = SortDirection.DESC;

  constructor(field: string, direction: SortDirection = SortDirection.DESC) {
    this.field = field;
    this.direction = direction;
  }
}

/**
 * Sort Options DTO
 * Supports multiple field sorting with priority
 */
export class SortOptionsDto {
  @ApiPropertyOptional({
    description: "Array of sort options (first has highest priority)",
    type: [SortOption],
    example: [
      { field: "priority", direction: "desc" },
      { field: "createdAt", direction: "desc" },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SortOption)
  @Transform(({ value }) => {
    if (typeof value === "string") {
      // Parse string format: "field:direction,field2:direction2"
      return value.split(",").map(sortStr => {
        const [field, direction = "desc"] = sortStr.trim().split(":");
        return new SortOption(field, direction as SortDirection);
      });
    }
    return value;
  })
  sorts?: SortOption[];

  /**
   * Add sort option
   */
  addSort(field: string, direction: SortDirection = SortDirection.DESC): this {
    if (!this.sorts) {
      this.sorts = [];
    }
    this.sorts.push(new SortOption(field, direction));
    return this;
  }

  /**
   * Get MongoDB sort object
   */
  getMongoSort(): Record<string, 1 | -1> {
    if (!this.sorts?.length) {
      return { createdAt: -1 };
    }

    return this.sorts.reduce(
      (sortObj, sort) => {
        sortObj[sort.field] = sort.direction === SortDirection.ASC ? 1 : -1;
        return sortObj;
      },
      {} as Record<string, 1 | -1>,
    );
  }

  /**
   * Get TypeORM sort object
   */
  getTypeOrmSort(): Record<string, "ASC" | "DESC"> {
    if (!this.sorts?.length) {
      return { createdAt: "DESC" };
    }

    return this.sorts.reduce(
      (sortObj, sort) => {
        sortObj[sort.field] =
          sort.direction === SortDirection.ASC ? "ASC" : "DESC";
        return sortObj;
      },
      {} as Record<string, "ASC" | "DESC">,
    );
  }

  /**
   * Get Sequelize sort array
   */
  getSequelizeSort(): [string, string][] {
    if (!this.sorts?.length) {
      return [["createdAt", "DESC"]];
    }

    return this.sorts.map(sort => [
      sort.field,
      sort.direction === SortDirection.ASC ? "ASC" : "DESC",
    ]);
  }

  /**
   * Get primary sort field
   */
  getPrimarySortField(): string {
    return this.sorts?.[0]?.field || "createdAt";
  }

  /**
   * Get primary sort direction
   */
  getPrimarySortDirection(): SortDirection {
    return this.sorts?.[0]?.direction || SortDirection.DESC;
  }

  /**
   * Check if sorting by specific field
   */
  isSortingBy(field: string): boolean {
    return this.sorts?.some(sort => sort.field === field) || false;
  }

  /**
   * Get sort direction for specific field
   */
  getSortDirection(field: string): SortDirection | null {
    const sortOption = this.sorts?.find(sort => sort.field === field);
    return sortOption?.direction || null;
  }

  /**
   * Remove sort for specific field
   */
  removeSort(field: string): this {
    if (this.sorts) {
      this.sorts = this.sorts.filter(sort => sort.field !== field);
    }
    return this;
  }

  /**
   * Clear all sorts
   */
  clearSorts(): this {
    this.sorts = [];
    return this;
  }

  /**
   * Check if has any sorts
   */
  hasSorts(): boolean {
    return Boolean(this.sorts?.length);
  }
}

/**
 * Advanced Sort Options with nested field support
 */
export class AdvancedSortOptionsDto extends SortOptionsDto {
  @ApiPropertyOptional({
    description: "Sort by nested object fields",
    example: { "user.profile.name": "asc", "user.createdAt": "desc" },
  })
  @IsOptional()
  @IsObject()
  nestedSorts?: Record<string, SortDirection>;

  @ApiPropertyOptional({
    description: "Custom sort functions or expressions",
    example: { totalScore: "(rating * reviews_count)" },
  })
  @IsOptional()
  @IsObject()
  customSorts?: Record<string, string>;

  /**
   * Get MongoDB sort with nested fields
   */
  getAdvancedMongoSort(): Record<string, 1 | -1> {
    const baseSort = this.getMongoSort();

    if (this.nestedSorts) {
      Object.entries(this.nestedSorts).forEach(([field, direction]) => {
        baseSort[field] = direction === SortDirection.ASC ? 1 : -1;
      });
    }

    return baseSort;
  }

  /**
   * Get aggregation pipeline sort stage
   */
  getAggregationSort(): Record<string, 1 | -1> {
    const sortObj: Record<string, 1 | -1> = {};

    // Add custom sorts first (highest priority)
    if (this.customSorts) {
      Object.keys(this.customSorts).forEach(field => {
        sortObj[field] = -1; // Default to descending for custom sorts
      });
    }

    // Add nested sorts
    if (this.nestedSorts) {
      Object.entries(this.nestedSorts).forEach(([field, direction]) => {
        sortObj[field] = direction === SortDirection.ASC ? 1 : -1;
      });
    }

    // Add regular sorts
    Object.assign(sortObj, this.getMongoSort());

    return sortObj;
  }

  /**
   * Build aggregation pipeline with custom sorting
   */
  buildAggregationPipeline(): unknown[] {
    const pipeline: unknown[] = [];

    // Add computed fields for custom sorts
    if (this.customSorts) {
      const addFields: Record<string, unknown> = {};
      Object.entries(this.customSorts).forEach(([field, expression]) => {
        addFields[field] = { $expr: expression };
      });
      pipeline.push({ $addFields: addFields });
    }

    // Add sort stage
    pipeline.push({ $sort: this.getAggregationSort() });

    return pipeline;
  }
}

/**
 * Predefined Sort Options
 */
export class PredefinedSortOptions {
  static readonly NEWEST_FIRST = new SortOptionsDto().addSort(
    "createdAt",
    SortDirection.DESC,
  );
  static readonly OLDEST_FIRST = new SortOptionsDto().addSort(
    "createdAt",
    SortDirection.ASC,
  );
  static readonly NAME_ASC = new SortOptionsDto().addSort(
    "name",
    SortDirection.ASC,
  );
  static readonly NAME_DESC = new SortOptionsDto().addSort(
    "name",
    SortDirection.DESC,
  );
  static readonly PRIORITY_HIGH = new SortOptionsDto()
    .addSort("priority", SortDirection.DESC)
    .addSort("createdAt", SortDirection.DESC);
  static readonly UPDATED_RECENT = new SortOptionsDto().addSort(
    "updatedAt",
    SortDirection.DESC,
  );
  static readonly ALPHABETICAL = new SortOptionsDto()
    .addSort("name", SortDirection.ASC)
    .addSort("id", SortDirection.ASC);
}

/**
 * Sort Validation Helper
 */
export class SortValidator {
  private allowedFields: Set<string>;
  private allowedNestedFields: Set<string>;

  constructor(allowedFields: string[], allowedNestedFields: string[] = []) {
    this.allowedFields = new Set(allowedFields);
    this.allowedNestedFields = new Set(allowedNestedFields);
  }

  /**
   * Validate sort options
   */
  validate(sortOptions: SortOptionsDto): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (sortOptions.sorts) {
      for (const sort of sortOptions.sorts) {
        if (!this.allowedFields.has(sort.field)) {
          errors.push(`Sort field '${sort.field}' is not allowed`);
        }
      }
    }

    if (
      sortOptions instanceof AdvancedSortOptionsDto &&
      sortOptions.nestedSorts
    ) {
      for (const field of Object.keys(sortOptions.nestedSorts)) {
        if (!this.allowedNestedFields.has(field)) {
          errors.push(`Nested sort field '${field}' is not allowed`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Sanitize sort options (remove invalid fields)
   */
  sanitize(sortOptions: SortOptionsDto): SortOptionsDto {
    if (sortOptions.sorts) {
      sortOptions.sorts = sortOptions.sorts.filter(sort =>
        this.allowedFields.has(sort.field),
      );
    }

    if (
      sortOptions instanceof AdvancedSortOptionsDto &&
      sortOptions.nestedSorts
    ) {
      const sanitizedNestedSorts: Record<string, SortDirection> = {};
      Object.entries(sortOptions.nestedSorts).forEach(([field, direction]) => {
        if (this.allowedNestedFields.has(field)) {
          sanitizedNestedSorts[field] = direction;
        }
      });
      sortOptions.nestedSorts = sanitizedNestedSorts;
    }

    return sortOptions;
  }
}

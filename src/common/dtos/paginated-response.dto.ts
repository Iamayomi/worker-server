import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsArray, IsBoolean, IsNumber, IsOptional, Min } from "class-validator";

/**
 * Pagination Meta
 * Matches the meta field in list responses
 */
export class PaginationMeta {
  @ApiProperty({
    description: "Current page number",
    example: 1,
    minimum: 1,
  })
  @IsNumber()
  @Min(1)
  page: number;

  @ApiProperty({
    description: "Number of items per page",
    example: 10,
    minimum: 1,
  })
  @IsNumber()
  @Min(1)
  limit: number;

  @ApiProperty({
    description: "Total number of items",
    example: 250,
  })
  @IsNumber()
  total: number;

  @ApiProperty({
    description: "Total number of pages",
    example: 25,
  })
  @IsNumber()
  totalPages: number;

  @ApiProperty({
    description: "Whether there is a next page",
    example: true,
  })
  @IsBoolean()
  hasNext: boolean;

  @ApiProperty({
    description: "Whether there is a previous page",
    example: false,
  })
  @IsBoolean()
  hasPrevious: boolean;
}

/**
 * Paginated Response DTO
 * Standardized paginated response format for list endpoints
 */
export class PaginatedResponseDto<T = unknown> {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ example: 200 })
  statusCode!: number;

  @ApiProperty({ example: "Success" })
  message!: string;

  @ApiProperty({
    description: "Array of data items",
    isArray: true,
  })
  @IsArray()
  data: T[];

  @ApiProperty({
    description: "Pagination metadata",
    type: PaginationMeta,
  })
  meta!: PaginationMeta;

  @ApiProperty({ type: String, format: "date-time" })
  timestamp!: string;

  constructor(data: T[], meta: PaginationMeta, message?: string) {
    this.success = true;
    this.statusCode = 200;
    this.message = message || "Data retrieved successfully";
    this.data = data;
    this.meta = meta;
    this.timestamp = new Date().toISOString();
  }

  /**
   * Create paginated response
   */
  static create<T>(
    data: T[],
    page: number,
    limit: number,
    total: number,
    message?: string,
  ): PaginatedResponseDto<T> {
    const totalPages = Math.ceil(total / limit);

    const meta: PaginationMeta = {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrevious: page > 1,
    };

    return new PaginatedResponseDto(data, meta, message);
  }

  /**
   * Create empty paginated response
   */
  static empty<T>(
    page: number = 1,
    limit: number = 10,
  ): PaginatedResponseDto<T> {
    return PaginatedResponseDto.create<T>([], page, limit, 0, "No data found");
  }
}

/**
 * Pagination Links (for HATEOS support)
 */
export class PaginationLinks {
  @ApiProperty({
    description: "Link to first page",
    required: false,
  })
  @IsOptional()
  first?: string;

  @ApiProperty({
    description: "Link to previous page",
    required: false,
  })
  @IsOptional()
  prev?: string;

  @ApiProperty({
    description: "Link to current page",
  })
  self: string;

  @ApiProperty({
    description: "Link to next page",
    required: false,
  })
  @IsOptional()
  next?: string;

  @ApiProperty({
    description: "Link to last page",
    required: false,
  })
  @IsOptional()
  last?: string;
}

/**
 * Enhanced Paginated Response with Links
 */
export class EnhancedPaginatedResponseDto<
  T = unknown,
> extends PaginatedResponseDto<T> {
  @ApiProperty({
    description: "Navigation links",
    type: PaginationLinks,
  })
  links: PaginationLinks;

  constructor(
    data: T[],
    meta: PaginationMeta,
    links: PaginationLinks,
    message?: string,
  ) {
    super(data, meta, message);
    this.links = links;
  }

  /**
   * Create enhanced paginated response with links
   */
  static createWithLinks<T>(
    data: T[],
    page: number,
    limit: number,
    total: number,
    baseUrl: string,
    queryParams?: Record<string, unknown>,
    message?: string,
  ): EnhancedPaginatedResponseDto<T> {
    const totalPages = Math.ceil(total / limit);
    const hasNext = page < totalPages;
    const hasPrevious = page > 1;

    const meta: PaginationMeta = {
      page,
      limit,
      total,
      totalPages,
      hasNext,
      hasPrevious,
    };

    const buildUrl = (pageNum: number): string => {
      const params = new URLSearchParams({
        page: pageNum.toString(),
        limit: limit.toString(),
        ...queryParams,
      });
      return `${baseUrl}?${params.toString()}`;
    };

    const links: PaginationLinks = {
      first: totalPages > 0 ? buildUrl(1) : undefined,
      prev: hasPrevious ? buildUrl(page - 1) : undefined,
      self: buildUrl(page),
      next: hasNext ? buildUrl(page + 1) : undefined,
      last: totalPages > 0 ? buildUrl(totalPages) : undefined,
    };

    return new EnhancedPaginatedResponseDto(data, meta, links, message);
  }
}

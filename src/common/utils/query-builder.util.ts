/**
 * Comprehensive Query Builder Utility
 * All-in-one solution for FindOne, FindMany, and advanced queries
 * Handles request mapping, filter building, pagination, sorting, and execution
 */

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface FindOneParams {
  id: string;
  fields?: string[];
  include?: string[];
  includeDeleted?: boolean;
}

export interface FindManyParams {
  page: number;
  limit: number;
  search?: string;
  sort_by?: string;
  sort_order: string;
  fields?: string[];
  include?: string[];
  dateRange?: { from?: string; to?: string };
  includeDeleted: boolean;
  filters: Record<string, any>;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface FindManyResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export interface Repository<TDoc, TEntity> {
  findById?: (id: string) => Promise<TDoc | null>;
  findMany: (filters: any) => Promise<TDoc[]>;
  aggregate?: (pipeline: any[]) => Promise<TDoc[]>;
  searchWithPagination?: (
    searchTerm: string,
    options: {
      page: number;
      limit: number;
      fields: string[];
      filters: Record<string, any>;
      sort: Record<string, "asc" | "desc">;
    },
  ) => Promise<{ items: TDoc[]; total: number }>;
}

// ============================================================================
// REQUEST MAPPING FUNCTIONS
// ============================================================================

/**
 * Generic FindOne request mapper
 * Maps incoming FindOne request with optional fields and includes
 */
export function buildFindOneRequest<T extends { id?: string }>(
  request: T,
): FindOneParams {
  const req = request as any;

  return {
    id: req.id || "",
    fields: req.fields || [],
    include: req.include || [],
    includeDeleted: req.include_deleted || req.includeDeleted || false,
  };
}

/**
 * Advanced FindMany request builder with full filter support
 * Handles pagination, sorting, search, filters, date ranges, and includes
 */
export function buildAdvancedFindManyRequest<
  T extends {
    page?: number;
    limit?: number;
    search?: string;
    sort_by?: string;
    sort_order?: string;
    fields?: string[];
    include?: string[];
    date_range?: { from?: string; to?: string };
    include_deleted?: boolean;
    filters?: any;
    [key: string]: unknown;
  },
>(
  request: T,
): {
  page: number;
  limit: number;
  search?: string;
  sort_by?: string;
  sort_order: string;
  fields: string[];
  include: string[];
  dateRange?: { from?: string; to?: string };
  includeDeleted: boolean;
  filters: Record<string, any>;
} {
  const req = request as any;

  // Extract pagination
  const page = req.page || 1;
  const limit = req.limit || 10;

  // Normalize sort order (default 'desc')
  const sortOrder =
    req.sort_order && typeof req.sort_order === "string"
      ? req.sort_order.toLowerCase()
      : "desc";

  // Extract filters
  let filters: Record<string, any> = {};
  if (req.filters) {
    if (typeof req.filters === "object" && !Array.isArray(req.filters)) {
      filters = { ...req.filters };
    }
  }

  // Handle date range
  let dateRange: { from?: string; to?: string } | undefined;
  if (req.date_range) {
    dateRange = {
      from: req.date_range.from,
      to: req.date_range.to,
    };
  }

  return {
    page,
    limit,
    search: req.search,
    sort_by: req.sort_by,
    sort_order: sortOrder,
    fields: req.fields || [],
    include: req.include || [],
    dateRange,
    includeDeleted: req.include_deleted || false,
    filters,
  };
}

/**
 * Build MongoDB query filters from advanced FindMany request
 * Converts gRPC filters to MongoDB filter format
 */
export function buildMongoFiltersFromRequest(request: {
  filters?: Record<string, any>;
  dateRange?: { from?: string; to?: string };
  includeDeleted?: boolean;
  search?: string;
  searchFields?: string[];
}): Record<string, any> {
  const mongoFilters: Record<string, any> = {};

  // Apply base filters
  if (request.filters) {
    Object.assign(mongoFilters, request.filters);
  }

  // Apply date range filter on created_at
  if (request.dateRange) {
    const { from, to } = request.dateRange;
    if (from || to) {
      mongoFilters.created_at = {};
      if (from) {
        mongoFilters.created_at.$gte = new Date(from);
      }
      if (to) {
        mongoFilters.created_at.$lte = new Date(to);
      }
    }
  }

  // Apply soft-delete filter
  if (!request.includeDeleted) {
    mongoFilters.deleted_at = { $exists: false };
  }

  // Apply text search filter
  if (
    request.search &&
    request.searchFields &&
    request.searchFields.length > 0
  ) {
    mongoFilters.$or = request.searchFields.map(field => ({
      [field]: { $regex: request.search, $options: "i" },
    }));
  }

  return mongoFilters;
}

/**
 * Build MongoDB sort object from FindMany request
 * Handles string sort_order values
 */
export function buildMongoSortFromRequest(request: {
  sort_by?: string;
  sort_order?: string;
}): Record<string, 1 | -1> {
  const sortBy = request.sort_by || "created_at";
  const sortOrder = request.sort_order;

  const direction: 1 | -1 =
    typeof sortOrder === "string" && sortOrder.toLowerCase() === "asc" ? 1 : -1;

  return { [sortBy]: direction };
}

/**
 * Build pagination response metadata
 */
export function buildPaginationMeta(
  totalCount: number,
  page: number,
  limit: number,
): {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
} {
  const totalPages = Math.ceil(totalCount / limit);

  return {
    page,
    limit,
    total: totalCount,
    totalPages,
    hasNext: page < totalPages,
    hasPrevious: page > 1,
  };
}

/**
 * Normalize page/limit with sane defaults (optional helper)
 */
export function normalizePaging(
  dto: { page?: number; limit?: number },
  defPage = 1,
  defLimit = 20,
) {
  const page = Number(dto.page) > 0 ? Number(dto.page) : defPage;
  const limit = Number(dto.limit) > 0 ? Number(dto.limit) : defLimit;
  return { page, limit };
}

/**
 * Complete FindMany handler - extracts params, builds filters, executes query
 * Returns data ready for response building
 */
export async function executeFindMany<TDoc, TEntity>(options: {
  request: any;
  repository: {
    findMany: (filters: any) => Promise<TDoc[]>;
    aggregate?: (pipeline: any[]) => Promise<TDoc[]>;
  };
  toDomainEntity: (doc: TDoc) => TEntity;
  searchFields?: string[];
  additionalFilters?: Record<string, any>;
}): Promise<{
  items: TEntity[];
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}> {
  const {
    request,
    repository,
    toDomainEntity,
    searchFields = [],
    additionalFilters = {},
  } = options;

  // Build request params
  const params = buildAdvancedFindManyRequest(request);

  // Build MongoDB filters
  const mongoFilters = buildMongoFiltersFromRequest({
    filters: { ...params.filters, ...additionalFilters },
    dateRange: params.dateRange,
    includeDeleted: params.includeDeleted,
    search: params.search,
    searchFields,
  });

  // Build sort
  const sort = buildMongoSortFromRequest({
    sort_by: params.sort_by,
    sort_order: params.sort_order,
  });

  // Execute query with pagination
  const skip = (params.page - 1) * params.limit;

  let docs: TDoc[];
  let totalCount: number;

  if (repository.aggregate) {
    // Use aggregation if available
    const [countResult, itemsResult] = await Promise.all([
      repository.findMany(mongoFilters).then(d => d.length),
      repository.aggregate([
        { $match: mongoFilters },
        { $sort: sort },
        { $skip: skip },
        { $limit: params.limit },
      ]),
    ]);

    docs = itemsResult;
    totalCount = countResult;
  } else {
    // Fallback to findMany only
    const allDocs = await repository.findMany(mongoFilters);
    totalCount = allDocs.length;
    docs = allDocs.slice(skip, skip + params.limit);
  }

  // Convert to domain entities
  const items = docs.map(toDomainEntity);

  // Build pagination metadata
  const paginationMeta = buildPaginationMeta(
    totalCount,
    params.page,
    params.limit,
  );

  return {
    items,
    totalCount,
    page: paginationMeta.page,
    limit: paginationMeta.limit,
    totalPages: paginationMeta.totalPages,
    hasNext: paginationMeta.hasNext,
    hasPrevious: paginationMeta.hasPrevious,
  };
}

/**
 * Complete FindOne handler - extracts ID, finds entity, handles not found
 * Returns entity or null
 */
export async function executeFindOne<TDoc, TEntity>(options: {
  request: any;
  repository: {
    findById: (id: string) => Promise<TDoc | null>;
  };
  toDomainEntity: (doc: TDoc) => TEntity;
}): Promise<TEntity | null> {
  const { request, repository, toDomainEntity } = options;

  const params = buildFindOneRequest(request);

  if (!params.id) {
    return null;
  }

  const doc = await repository.findById(params.id);

  if (!doc) {
    return null;
  }

  return toDomainEntity(doc);
}

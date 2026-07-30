import { FindManyOptions, ObjectLiteral, Repository } from "typeorm";

export interface CursorPaginationResult<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export class CursorPaginationUtil {
  static async paginate<T extends ObjectLiteral>(
    repo: Repository<T>,
    options: {
      cursor?: string;
      limit?: number;
      orderField?: string;
      cursorField?: string;
      where?: FindManyOptions<T>["where"];
    },
  ): Promise<CursorPaginationResult<T>> {
    const limit = Math.min(options.limit || 10, 100);
    const orderField = options.orderField || "created_at";
    const cursorField = options.cursorField || "id";

    const take = limit + 1;

    const findOptions: FindManyOptions<T> = {
      where: options.where,
      order: { [orderField]: "DESC", [cursorField]: "DESC" } as any,
      take,
    };

    if (options.cursor) {
      findOptions.where = {
        ...(options.where as any),
        [cursorField]: options.cursor,
      };
    }

    const entities = await repo.find(findOptions);
    const hasMore = entities.length > limit;
    const items = hasMore ? entities.slice(0, limit) : entities;

    const lastItem = items[items.length - 1];
    const nextCursor = hasMore && lastItem ? (lastItem as any)[cursorField] : null;

    return { items, nextCursor, hasMore };
  }
}

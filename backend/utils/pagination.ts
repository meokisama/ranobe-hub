import type { Request } from "express";
import type { Model, PopulateOptions, QueryFilter, SortOrder } from "mongoose";

const DEFAULT_LIMIT = 20;

/** One page of `model` plus the `pagination` block the frontend reads. page/limit are validated by `validatePagination`. */
export async function paginate<T>(
  model: Model<T>,
  req: Request,
  options: { filter?: QueryFilter<T>; sort: Record<string, SortOrder>; populate?: PopulateOptions },
) {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || DEFAULT_LIMIT;
  const filter = options.filter ?? {};

  let query = model.find(filter).select("-__v").sort(options.sort).skip((page - 1) * limit).limit(limit);
  if (options.populate) query = query.populate(options.populate);

  const [items, total] = await Promise.all([query, model.countDocuments(filter)]);
  return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

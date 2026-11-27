import type { Request, Response } from "express";
import type { QueryFilter } from "mongoose";
import Hako, { type IHako } from "../models/Hako.js";
import { paginate } from "../utils/pagination.js";
import { revalidateFrontend } from "../utils/revalidate.js";
import { notFound } from "../utils/httpError.js";
import type { TypedRequest } from "../types/request.js";

interface HakoBody {
  name: string;
  hakoId?: string;
  uploader?: string;
  translator?: string;
  lastUpdated?: Date | null;
  epub?: string | null;
  pdf?: string | null;
}

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Optional filters: `q` (name contains), `uploader`, `translator`. Non-string values are ignored. */
export const getAllHakos = async (req: Request, res: Response) => {
  const { q, uploader, translator } = req.query;
  const filter: QueryFilter<IHako> = {};
  if (typeof q === "string" && q.trim()) filter.name = { $regex: escapeRegex(q.trim()), $options: "i" };
  if (typeof uploader === "string") filter.uploader = uploader;
  if (typeof translator === "string") filter.translator = translator;

  const { items, pagination } = await paginate(Hako, req, { filter, sort: { lastUpdated: -1, createdAt: -1 } });
  res.json({ hakos: items, pagination });
};

export const getHakoById = async (req: Request, res: Response) => {
  const hako = await Hako.findById(req.params.id);
  if (!hako) throw notFound("hako");
  res.json(hako);
};

/** `hakoId` is the id on Hako itself, from the original data.json import. */
export const getHakoByHakoId = async (req: Request, res: Response) => {
  const hako = await Hako.findOne({ hakoId: req.params.hakoId });
  if (!hako) throw notFound("hako");
  res.json(hako);
};

function fields(body: HakoBody) {
  return {
    name: body.name,
    uploader: body.uploader ?? "",
    translator: body.translator ?? "",
    lastUpdated: body.lastUpdated || null,
    epub: body.epub || null,
    pdf: body.pdf || null,
  };
}

/** A duplicate hakoId is rejected by the unique index (409 from the error handler). */
export const createHako = async (req: TypedRequest<HakoBody>, res: Response) => {
  const hako = await Hako.create({ ...fields(req.body), hakoId: req.body.hakoId || undefined });
  revalidateFrontend("hakos");
  res.status(201).json(hako);
};

export const updateHako = async (req: TypedRequest<HakoBody>, res: Response) => {
  const { hakoId } = req.body;
  // The hakoId index is sparse: a cleared id must be removed, not stored as null, or two cleared records collide.
  const update = hakoId ? { $set: { ...fields(req.body), hakoId } } : { $set: fields(req.body), $unset: { hakoId: 1 } };
  const hako = await Hako.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!hako) throw notFound("hako");
  revalidateFrontend("hakos");
  res.json(hako);
};

export const deleteHako = async (req: Request, res: Response) => {
  const hako = await Hako.findByIdAndDelete(req.params.id);
  if (!hako) throw notFound("hako");
  revalidateFrontend("hakos");
  res.json({ msg: "Đã xóa hako" });
};

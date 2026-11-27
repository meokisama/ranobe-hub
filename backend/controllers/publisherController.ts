import type { Request, Response } from "express";
import Publisher from "../models/Publisher.js";
import Ebook from "../models/Ebook.js";
import { revalidateFrontend } from "../utils/revalidate.js";
import { badRequest, notFound } from "../utils/httpError.js";
import type { TypedRequest } from "../types/request.js";

interface PublisherBody {
  name: string;
}

export const getAllPublishers = async (_req: Request, res: Response) => {
  res.json(await Publisher.find().select("-__v").sort({ name: 1 }));
};

/** A duplicate name is rejected by the unique index (409 from the error handler). */
export const createPublisher = async (req: TypedRequest<PublisherBody>, res: Response) => {
  const publisher = await Publisher.create({ name: req.body.name });
  res.status(201).json(publisher);
};

/** Publisher names render on the ebook pages, so a rename rebuilds those. */
export const updatePublisher = async (req: TypedRequest<PublisherBody>, res: Response) => {
  const publisher = await Publisher.findByIdAndUpdate(req.params.id, { name: req.body.name }, { new: true, runValidators: true });
  if (!publisher) throw notFound("nhãn hiệu");
  revalidateFrontend("ebooks");
  res.json(publisher);
};

export const deletePublisher = async (req: Request, res: Response) => {
  if (await Ebook.exists({ publisher: req.params.id })) throw badRequest("Không thể xóa: nhãn hiệu vẫn đang được dùng bởi ebook");
  const publisher = await Publisher.findByIdAndDelete(req.params.id);
  if (!publisher) throw notFound("nhãn hiệu");
  res.json({ msg: "Đã xóa nhãn hiệu" });
};

import type { Request, Response } from "express";
import Konorano from "../models/Konorano.js";
import { notifySubscribers } from "./subscriberController.js";
import { paginate } from "../utils/pagination.js";
import { revalidateFrontend } from "../utils/revalidate.js";
import { removeBookFiles, uploadedFile } from "../utils/uploads.js";
import { badRequest, notFound } from "../utils/httpError.js";
import type { TypedRequest } from "../types/request.js";

interface KonoranoBody {
  name: string;
  /** Falls back to the schema default, 宝島社. */
  author?: string;
  releaseDate: Date;
  viURL: string;
  notify?: boolean;
}

export const getAllKonoranos = async (req: Request, res: Response) => {
  const { items, pagination } = await paginate(Konorano, req, { sort: { createdAt: -1 } });
  res.json({ konoranos: items, pagination });
};

export const getKonoranoById = async (req: Request, res: Response) => {
  const konorano = await Konorano.findById(req.params.id);
  if (!konorano) throw notFound("sách");
  res.json(konorano);
};

export const createKonorano = async (req: TypedRequest<KonoranoBody>, res: Response) => {
  const cover = uploadedFile(req, "cover");
  const book = uploadedFile(req, "konorano");
  if (!cover || !book) throw badRequest("Cần upload cả ảnh bìa và file sách");

  const { name, author, releaseDate, viURL, notify } = req.body;
  const konorano = await Konorano.create({
    name,
    author: author || undefined,
    releaseDate,
    viURL,
    coverImage: cover.filename,
    filePath: book.filename,
  });

  revalidateFrontend("konoranos");
  if (notify !== false) void notifySubscribers(name);
  res.status(201).json(konorano);
};

export const updateKonorano = async (req: TypedRequest<KonoranoBody>, res: Response) => {
  const cover = uploadedFile(req, "cover");
  const book = uploadedFile(req, "konorano");
  const { name, author, releaseDate, viURL } = req.body;

  // The pre-update document, so the replaced files can be removed after the write succeeds.
  const previous = await Konorano.findByIdAndUpdate(req.params.id, {
    $set: {
      name,
      releaseDate,
      viURL,
      ...(author && { author }),
      ...(cover && { coverImage: cover.filename }),
      ...(book && { filePath: book.filename }),
    },
  });
  if (!previous) throw notFound("sách");

  await removeBookFiles({ cover: cover && previous.coverImage, book: book && previous.filePath });
  revalidateFrontend("konoranos");
  res.json(await Konorano.findById(req.params.id));
};

export const deleteKonorano = async (req: Request, res: Response) => {
  const konorano = await Konorano.findByIdAndDelete(req.params.id);
  if (!konorano) throw notFound("sách");
  await removeBookFiles({ cover: konorano.coverImage, book: konorano.filePath });
  revalidateFrontend("konoranos");
  res.json({ msg: "Đã xóa sách" });
};

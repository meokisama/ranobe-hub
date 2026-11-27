import type { Request, Response } from "express";
import Ebook from "../models/Ebook.js";
import Publisher from "../models/Publisher.js";
import { notifySubscribers } from "./subscriberController.js";
import { paginate } from "../utils/pagination.js";
import { revalidateFrontend } from "../utils/revalidate.js";
import { removeBookFiles, uploadedFile } from "../utils/uploads.js";
import { badRequest, notFound } from "../utils/httpError.js";
import type { TypedRequest } from "../types/request.js";

interface EbookBody {
  name: string;
  author: string;
  illustrator?: string;
  releaseDate: Date;
  publisher: string;
  /** Email subscribers about a new upload; defaults to true. */
  notify?: boolean;
}

const POPULATE = { path: "publisher", select: "name" };

async function assertPublisher(id: string): Promise<void> {
  if (!(await Publisher.exists({ _id: id }))) throw notFound("nhãn hiệu");
}

export const getAllEbooks = async (req: Request, res: Response) => {
  const { items, pagination } = await paginate(Ebook, req, { sort: { createdAt: -1 }, populate: POPULATE });
  res.json({ ebooks: items, pagination });
};

export const getEbookById = async (req: Request, res: Response) => {
  const ebook = await Ebook.findById(req.params.id).populate(POPULATE);
  if (!ebook) throw notFound("ebook");
  res.json(ebook);
};

export const createEbook = async (req: TypedRequest<EbookBody>, res: Response) => {
  const cover = uploadedFile(req, "cover");
  const book = uploadedFile(req, "ebook");
  if (!cover || !book) throw badRequest("Cần upload cả ảnh bìa và file ebook");

  const { name, author, illustrator, releaseDate, publisher, notify } = req.body;
  await assertPublisher(publisher);

  const ebook = await Ebook.create({
    name,
    author,
    illustrator: illustrator || undefined,
    releaseDate,
    publisher,
    coverImage: cover.filename,
    filePath: book.filename,
  });

  revalidateFrontend("ebooks");
  if (notify !== false) void notifySubscribers(name);
  res.status(201).json(await ebook.populate(POPULATE));
};

export const updateEbook = async (req: TypedRequest<EbookBody>, res: Response) => {
  const cover = uploadedFile(req, "cover");
  const book = uploadedFile(req, "ebook");
  const { name, author, illustrator, releaseDate, publisher } = req.body;
  await assertPublisher(publisher);

  // The pre-update document, so the replaced files can be removed after the write succeeds.
  const previous = await Ebook.findByIdAndUpdate(req.params.id, {
    $set: {
      name,
      author,
      illustrator: illustrator || "Unknown",
      releaseDate,
      publisher,
      ...(cover && { coverImage: cover.filename }),
      ...(book && { filePath: book.filename }),
    },
  });
  if (!previous) throw notFound("ebook");

  await removeBookFiles({ cover: cover && previous.coverImage, book: book && previous.filePath });
  revalidateFrontend("ebooks");
  res.json(await Ebook.findById(req.params.id).populate(POPULATE));
};

export const deleteEbook = async (req: Request, res: Response) => {
  const ebook = await Ebook.findByIdAndDelete(req.params.id);
  if (!ebook) throw notFound("ebook");
  await removeBookFiles({ cover: ebook.coverImage, book: ebook.filePath });
  revalidateFrontend("ebooks");
  res.json({ msg: "Đã xóa ebook" });
};

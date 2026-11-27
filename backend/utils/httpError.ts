/** Thrown from handlers; the error middleware turns it into `{ msg }` with this status. */
export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export const notFound = (what: string) => new HttpError(404, `Không tìm thấy ${what}`);
export const badRequest = (message: string) => new HttpError(400, message);

import axios from "axios";
import { api } from "./api";

// Cloudflare rejects request bodies over 100MB, so a book goes up in parts.
const PART_BYTES = 16 * 1024 * 1024;
const ATTEMPTS = 3;

/** Sends a book in parts. Resolves to the upload id the form posts as `bookUploadId` in place of the file. */
export async function uploadBook(file: File, onProgress: (percent: number) => void): Promise<string> {
  const id = crypto.randomUUID();
  for (let offset = 0; offset < file.size; offset += PART_BYTES) {
    for (let attempt = 1; ; attempt++) {
      try {
        await api.put(`/uploads/${id}`, file.slice(offset, offset + PART_BYTES), {
          params: { offset },
          headers: { "Content-Type": "application/octet-stream" },
          onUploadProgress: (event) => onProgress(Math.floor(((offset + event.loaded) / file.size) * 100)),
        });
        break;
      } catch (error) {
        // Only a dropped connection is worth another try: the server discards a part it did not finish.
        if (attempt === ATTEMPTS || (axios.isAxiosError(error) && error.response)) throw error;
      }
    }
  }
  return id;
}

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Returns true on success or if the file is missing. */
export async function deleteFileIfExists(filePath: string): Promise<boolean> {
  try {
    await fs.unlink(filePath);
    console.log(`Deleted file: ${filePath}`);
    return true;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      // File doesn't exist: not an error
      return true;
    }
    console.error(`Error deleting file ${filePath}:`, err);
    return false;
  }
}

/** defaultFilename is never deleted. */
export async function deleteOldFile(filename: string, uploadType = "ebooks", defaultFilename: string | null = null): Promise<boolean> {
  if (defaultFilename && filename === defaultFilename) {
    return true;
  }

  const filePath = path.join(__dirname, `../uploads/${uploadType}`, filename);
  return await deleteFileIfExists(filePath);
}

export async function createDirIfNotExists(dirPath: string): Promise<boolean> {
  try {
    await fs.mkdir(dirPath, { recursive: true });
    console.log(`Ensured directory exists: ${dirPath}`);
    return true;
  } catch (err) {
    console.error(`Error creating directory ${dirPath}:`, err);
    return false;
  }
}

export async function initializeUploadDirs(): Promise<void> {
  const baseDir = path.join(__dirname, "../uploads");
  const dirs = [baseDir, path.join(baseDir, "covers"), path.join(baseDir, "ebooks")];

  for (const dir of dirs) {
    await createDirIfNotExists(dir);
  }
}

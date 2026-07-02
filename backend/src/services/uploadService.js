import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { v4 as uuidv4 } from "uuid";
import { prisma } from "../prisma/client.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

const categoryDirMap = {
  PRODUCT_IMAGE: "products",
  COMPANY_LOGO: "branding",
  USER_AVATAR: "avatars",
  DOCUMENT: "documents",
};

const imageCategories = new Set(["PRODUCT_IMAGE", "COMPANY_LOGO", "USER_AVATAR"]);
const allowedMimeTypes = {
  PRODUCT_IMAGE: ["image/jpeg", "image/png", "image/webp"],
  COMPANY_LOGO: ["image/jpeg", "image/png", "image/webp", "image/svg+xml"],
  USER_AVATAR: ["image/jpeg", "image/png", "image/webp"],
  DOCUMENT: ["application/pdf", "image/jpeg", "image/png"],
};

const ensureCategory = (category) => {
  if (!categoryDirMap[category]) {
    throw new ApiError(400, "Unsupported upload category");
  }

  return category;
};

const publicPathFor = (relativePath) => `/uploads/${relativePath.replaceAll("\\", "/")}`;

export const saveUploadedFile = async ({ file, category, userId }) => {
  const normalizedCategory = ensureCategory(category);
  const allowed = allowedMimeTypes[normalizedCategory] ?? [];

  if (!allowed.includes(file.mimetype)) {
    throw new ApiError(400, `Unsupported file type for ${normalizedCategory.toLowerCase()}`);
  }

  const rootDir = path.resolve(process.cwd(), env.uploadDir);
  const categoryDir = path.join(rootDir, categoryDirMap[normalizedCategory]);
  await fs.mkdir(categoryDir, { recursive: true });

  const fileId = uuidv4();
  let fileName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "-");
  let mimeType = file.mimetype;
  let outputBuffer = file.buffer;
  let width = null;
  let height = null;

  if (imageCategories.has(normalizedCategory) && file.mimetype !== "image/svg+xml") {
    const optimized = sharp(file.buffer).rotate().resize({ width: 1600, withoutEnlargement: true });
    const metadata = await optimized.metadata();
    width = metadata.width ?? null;
    height = metadata.height ?? null;
    outputBuffer = await optimized.webp({ quality: 82 }).toBuffer();
    fileName = `${fileId}.webp`;
    mimeType = "image/webp";
  } else if (normalizedCategory === "DOCUMENT") {
    fileName = `${fileId}-${fileName}`;
  } else {
    fileName = `${fileId}-${fileName}`;
  }

  const relativeStoragePath = path.join(categoryDirMap[normalizedCategory], fileName);
  const absolutePath = path.join(rootDir, relativeStoragePath);
  await fs.writeFile(absolutePath, outputBuffer);

  return prisma.uploadAsset.create({
    data: {
      category: normalizedCategory,
      originalName: file.originalname,
      fileName,
      mimeType,
      storagePath: absolutePath,
      publicUrl: publicPathFor(relativeStoragePath),
      size: outputBuffer.byteLength,
      width,
      height,
      uploadedById: userId ?? null,
    },
  });
};


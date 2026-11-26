"use client";

type CompressOptions = {
  maxWidth: number;
  maxHeight: number;
  quality?: number;
};

export type CompressedImage = {
  blob: Blob;
  width: number;
  height: number;
  fileName: string;
};

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Gambar tidak dapat dibaca."));
    };
    image.src = url;
  });
}

export async function compressImage(
  file: File,
  { maxWidth, maxHeight, quality = 0.86 }: CompressOptions,
): Promise<CompressedImage> {
  const image = await loadImage(file);
  const pixelLimit = 40_000_000;
  const initialScale = Math.min(
    1,
    maxWidth / image.naturalWidth,
    maxHeight / image.naturalHeight,
    Math.sqrt(pixelLimit / (image.naturalWidth * image.naturalHeight)),
  );

  const width = Math.max(1, Math.round(image.naturalWidth * initialScale));
  const height = Math.max(1, Math.round(image.naturalHeight * initialScale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Perangkat tidak mendukung pengolahan gambar.");

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/webp", quality);
  });

  canvas.width = 0;
  canvas.height = 0;

  if (!blob) throw new Error("Gambar belum bisa dikompres.");

  const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
  return {
    blob,
    width,
    height,
    fileName: `${baseName}.webp`,
  };
}

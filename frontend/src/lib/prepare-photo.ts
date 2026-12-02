/** Normalize phone photos before upload, keeping camera/closet payloads within API limits. */
export async function preparePhoto(
  source: File,
): Promise<{ file: File; dataUrl: string }> {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(source.type) ||
    source.size > 10 * 1024 * 1024
  ) {
    throw new Error("Choose a JPG, PNG, or WebP photo under 10 MB.");
  }
  const objectUrl = URL.createObjectURL(source);
  try {
    const image = new Image();
    image.src = objectUrl;
    await image.decode().catch(() => {
      throw new Error("This photo could not be opened. Try another image.");
    });
    if (Math.min(image.naturalWidth, image.naturalHeight) < 256) {
      throw new Error("Choose a photo at least 256 pixels wide and tall.");
    }
    const scale = Math.min(
      1,
      1600 / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const context = canvas.getContext("2d");
    if (!context)
      throw new Error("Photo processing is unavailable in this browser.");
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (value) =>
          value
            ? resolve(value)
            : reject(new Error("Could not prepare this photo.")),
        "image/jpeg",
        0.85,
      ),
    );
    if (dataUrl.length > 2_000_000)
      throw new Error("This photo is too detailed. Try a smaller crop.");
    return {
      file: new File([blob], source.name.replace(/\.[^.]+$/, "") + ".jpg", {
        type: "image/jpeg",
      }),
      dataUrl,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

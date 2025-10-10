import axios from "axios";

const isMobile = typeof window !== "undefined" && window.innerWidth < 768;

//uploadFileToS3

export const uploadS3File = async (
  file: File,
  folder: string = "uploads"
): Promise<string | null> => {
  try {
    // Step 1: Ask backend for signed URL
    const { data } = await axios.post("/api/auth/sign_s3", {
      fileName: file.name,
      fileType: file.type,
      folderName: folder,
    });

    const { uploadURL, fileURL } = data;

    // Step 2: Upload file directly to S3
    await fetch(uploadURL, {
      method: "PUT",
      body: file,
      headers: {
        "Content-Type": file.type.split(";")[0], // ensure matches backend
      },
    });

    return fileURL;
  } catch (err) {
    console.error("uploadS3File failed:", err);
    return null;
  }
};


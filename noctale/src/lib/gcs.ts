import { Storage } from "@google-cloud/storage";
import path from "path";

let storage: Storage | null = null;

export function getStorage(): Storage {
  if (storage) return storage;

  const credentials = process.env.GOOGLE_CLOUD_CREDENTIALS?.trim();
  const bucketName = process.env.GCS_BUCKET_NAME;

  if (!bucketName) {
    throw new Error("GCS_BUCKET_NAME environment variable is required");
  }

  if (credentials) {
    // Remove quotes if present (common in .env files)
    const cleanCredentials = credentials.replace(/^["']|["']$/g, '');
    
    // Parse credentials if provided as JSON string
    try {
      const creds = JSON.parse(cleanCredentials);
      storage = new Storage({ credentials: creds });
    } catch {
      // If parsing fails, assume it's a path to a credentials file
      // Resolve relative paths from the project root
      const credentialsPath = path.isAbsolute(cleanCredentials) 
        ? cleanCredentials 
        : path.resolve(process.cwd(), cleanCredentials);
      storage = new Storage({ keyFilename: credentialsPath });
    }
  } else {
    // Use default credentials (e.g., from environment or service account)
    storage = new Storage();
  }

  return storage;
}

export async function generateSignedUrl(
  fileName: string,
  contentType: string = "image/jpeg"
): Promise<string> {
  const storage = getStorage();
  const bucketName = process.env.GCS_BUCKET_NAME!;
  const bucket = storage.bucket(bucketName);

  const file = bucket.file(fileName);
  const [url] = await file.getSignedUrl({
    version: "v4",
    action: "write",
    expires: Date.now() + 15 * 60 * 1000, // 15 minutes
    contentType,
  });

  return url;
}

export function getPublicUrl(fileName: string): string {
  const bucketName = process.env.GCS_BUCKET_NAME!;
  return `https://storage.googleapis.com/${bucketName}/${fileName}`;
}

export async function getSignedReadUrl(
  fileName: string,
  expiresIn: number = 7 * 24 * 60 * 60 * 1000 // 7 days
): Promise<string> {
  const storage = getStorage();
  const bucketName = process.env.GCS_BUCKET_NAME!;
  const bucket = storage.bucket(bucketName);

  const file = bucket.file(fileName);
  const [url] = await file.getSignedUrl({
    version: "v4",
    action: "read",
    expires: Date.now() + expiresIn,
  });

  return url;
}


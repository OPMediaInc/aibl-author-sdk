import type { MediaImportFromUrlOutput } from './types';

export type MediaAssetScope = 'ORGANIZATION' | 'SITE' | 'POST' | 'DISCUSSION';

export interface UploadMediaOptions {
  /**
   * Base URL of the AIBL Author instance (e.g. "https://author.example.com" or "http://localhost:3000").
   * A trailing "/api/trpc" suffix is automatically stripped if present.
   */
  baseUrl: string;

  /**
   * Function or static string providing the Bearer access token for authentication.
   */
  getAccessToken?: () => Promise<string | null | undefined> | string | null | undefined;

  /**
   * Optional additional HTTP headers.
   */
  headers?: Record<string, string>;

  /**
   * Optional custom fetch implementation (useful in tests or edge runtimes).
   */
  fetch?: typeof fetch;

  /**
   * Binary file content to upload.
   */
  file: Buffer | Uint8Array | Blob | File;

  /**
   * Filename sent with the multipart upload.
   */
  filename: string;

  /**
   * Optional MIME type hint. Server-side magic-byte sniffing fills in missing or generic types.
   */
  mimeType?: string;

  /**
   * Organization slug or ID.
   */
  orgSlugOrId: string;

  /**
   * Optional Core / site slug or ID.
   */
  coreSlugOrId?: string;

  /**
   * Optional Post slug or ID.
   */
  postSlugOrId?: string;

  /**
   * Optional asset scope.
   */
  scope?: MediaAssetScope;

  /**
   * Optional existing asset ID to create a new version of.
   */
  assetId?: string;

  /**
   * Optional manual alt text.
   */
  altText?: string;

  /**
   * Optional manual transcript or markdown content.
   */
  transcript?: string;

  /**
   * Whether to submit the created draft version for editorial review when applicable.
   */
  submitForReview?: boolean;
}

/**
 * Uploads a local/binary media file to the AIBL Author instance via multipart `POST /api/media/upload`.
 */
export async function uploadMedia(
  options: UploadMediaOptions,
): Promise<MediaImportFromUrlOutput> {
  const normalizedBase = options.baseUrl
    .replace(/\/+$/, '')
    .replace(/\/api\/trpc$/, '');
  const uploadUrl = `${normalizedBase}/api/media/upload`;

  const formData = new FormData();
  const fileBlob =
    options.file instanceof Blob
      ? options.file
      : new Blob([new Uint8Array(options.file)], {
          type: options.mimeType || 'application/octet-stream',
        });

  formData.append('file', fileBlob, options.filename);
  formData.append('orgSlugOrId', options.orgSlugOrId);
  formData.append('filename', options.filename);

  if (options.coreSlugOrId !== undefined) {
    formData.append('coreSlugOrId', options.coreSlugOrId);
  }
  if (options.postSlugOrId !== undefined) {
    formData.append('postSlugOrId', options.postSlugOrId);
  }
  if (options.scope !== undefined) {
    formData.append('scope', options.scope);
  }
  if (options.assetId !== undefined) {
    formData.append('assetId', options.assetId);
  }
  if (options.altText !== undefined) {
    formData.append('altText', options.altText);
  }
  if (options.transcript !== undefined) {
    formData.append('transcript', options.transcript);
  }
  if (options.submitForReview !== undefined) {
    formData.append('submitForReview', String(options.submitForReview));
  }

  const headers: Record<string, string> = {
    ...(options.headers || {}),
  };

  if (options.getAccessToken) {
    const token = await options.getAccessToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const fetchImpl = options.fetch ?? fetch;
  const response = await fetchImpl(uploadUrl, {
    method: 'POST',
    headers,
    body: formData,
  });

  if (!response.ok) {
    let errorMessage = `Upload failed with status ${response.status}`;
    try {
      const errorBody = (await response.json()) as { error?: string; message?: string };
      if (errorBody?.error || errorBody?.message) {
        errorMessage = errorBody.error || errorBody.message || errorMessage;
      }
    } catch {
      const text = await response.text().catch(() => '');
      if (text) {
        errorMessage = `${errorMessage}: ${text}`;
      }
    }
    throw new Error(errorMessage);
  }

  return (await response.json()) as MediaImportFromUrlOutput;
}

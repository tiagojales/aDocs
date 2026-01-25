/**
 * @file This file defines Next.js Server Actions that act as a secure bridge
 * between the client-side components and the external Python backend API running on AWS.
 * This approach prevents the backend API URL from being exposed in the browser.
 */

"use server";

// --- TYPE DEFINITIONS ---

type PresignedUploadDetails = {
  originalFileName: string;
  key: string;
  post_details: {
    url: string;
    fields: Record<string, string>;
  };
};

type MergeTriggerResult = {
  message: string;
  downloadUrl: string;
};

// --- PRIVATE FUNCTIONS ---

const API_URL = process.env.PDF_MERGE_API_URL;

async function apiPost(path: string, body: object) {
  if (!API_URL) {
    throw new Error(
      "Configuration Error: The backend API URL is not set. Please ensure the PDF_MERGE_API_URL environment variable is configured."
    );
  }

  const fullUrl = `${API_URL}${path}`;

  const response = await fetch(fullUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    // Ensure that requests are not cached. This forces a fresh call to the backend
    // every time, which is essential for operations like generating unique presigned URLs.
    cache: "no-store",
  });

  const responseText = await response.text();
  let responseJson;
  try {
    if (responseText) {
      responseJson = JSON.parse(responseText);
    }
  } catch (e) {
    // If JSON parsing fails on a non-OK response, we'll handle it below.
    // This just prevents a crash if the error response itself isn't valid JSON.
  }
  
  if (!response.ok) {
    const errorMessage = responseJson?.error || responseText || response.statusText;
    throw new Error(`Backend API Error: ${errorMessage}`);
  }

  if (!responseJson) {
      throw new Error("API Error: The backend returned a successful status code but the response body was empty or not valid JSON.");
  }

  return responseJson;
}

// --- PUBLIC SERVER ACTIONS ---

/**
 * Requests presigned URLs from the backend for a list of files.
 * @param fileMetadatas An array of objects, each containing file metadata like name and type.
 * @returns A promise that resolves to a list of upload targets, including the presigned URL details and the final S3 object key.
 */
export async function getUploadUrls(
  fileMetadatas: { name: string; type: string }[]
): Promise<PresignedUploadDetails[]> {
  // CORREÇÃO: Envia o corpo da requisição com a chave 'fileMetadatas',
  // que é o formato esperado pelo backend atualizado.
  const result = await apiPost("/upload", { fileMetadatas });
  return result.uploads;
}

/**
 * Triggers the final PDF merge process on the backend.
 * @param fileKeys An ordered array of S3 object keys for the files to be merged.
 * @returns A promise that resolves to an object containing a success message and the download URL for the merged PDF.
 */
export async function triggerPdfMerge(
  fileKeys: string[]
): Promise<MergeTriggerResult> {
  const result = await apiPost("/merge", { fileKeys });
  return result;
}

/**
 * @file This file defines Next.js Server Actions that act as a secure bridge
 * between the client-side components and the external Python backend API running on AWS.
 * This approach prevents the backend API URL from being exposed in the browser.
 */

"use server";

// --- TYPE DEFINITIONS ---

type PresignedUploadDetails = {
  originalFileName: string;
  post_details: {
    url: string;
    fields: Record<string, string>; // Contains the S3 key
  };
};

type MergeTriggerResult = {
  message: string;
  downloadUrl: string;
};

// --- PRIVATE FUNCTIONS ---

const API_URL = process.env.PDF_MERGE_API_URL;

async function apiPost(path: string, body: object) {
  // ===================== DEBUGGING LOG =====================
  console.log("--- [Amplify Debug] Verificando Variável de Ambiente ---");
  console.log("Valor de PDF_MERGE_API_URL:", process.env.PDF_MERGE_API_URL);
  console.log("--- Fim do Debug ---");
  // =========================================================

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
    cache: "no-store",
  });

  const responseText = await response.text();
  let responseJson;
  try {
    if (responseText) {
      responseJson = JSON.parse(responseText);
    }
  } catch (e) {
    // JSON parsing might fail on non-OK responses, handled below.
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
 * @param files An array of objects from the frontend, each containing at least a 'name' property.
 * @returns A promise that resolves to a list of upload targets.
 */
export async function getUploadUrls(
  files: { name: string }[]
): Promise<PresignedUploadDetails[]> {
  // Call the API with the '/upload' path.
  const result = await apiPost("/upload", { fileNames: files.map((f) => f.name) });
  // The backend's response wraps the array in an 'uploads' key, which we extract here.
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

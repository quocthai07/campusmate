import { Platform } from 'react-native';
import {
  materialProblem,
  type DocumentItem,
  type Note,
  type NoteInput,
  type UploadFileAsset,
} from '@/features/materials/material-rules';
import { getCacheNamespace } from './cache';
import { ApiError, apiRequest, jsonBody, parseResponse } from './client';

export type { DocumentItem, Note, NoteInput, UploadFileAsset } from '@/features/materials/material-rules';

async function send<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await apiRequest('/api/v1' + path, init);
  if (response.ok) return parseResponse<T>(response);
  const body = await response.clone().json().catch(() => null);
  const problem = materialProblem(response.status, body);
  try {
    return await parseResponse<T>(response);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    throw new ApiError(problem.message ?? error.message, error.status, problem.fields, error.code);
  }
}

export const listNotes = (subjectId: string, signal?: AbortSignal) =>
  send<Note[]>(`/subjects/${subjectId}/notes`, { signal });

export const getNote = (noteId: string, signal?: AbortSignal) =>
  send<Note>(`/notes/${noteId}`, { signal });

export const createNote = (subjectId: string, input: NoteInput) =>
  send<Note>(`/subjects/${subjectId}/notes`, jsonBody('POST', input));

export const updateNote = (noteId: string, input: NoteInput) =>
  send<Note>(`/notes/${noteId}`, jsonBody('PUT', input));

export const deleteNote = (noteId: string) =>
  send<void>(`/notes/${noteId}`, { method: 'DELETE' });

export const listDocuments = (subjectId: string, signal?: AbortSignal) =>
  send<DocumentItem[]>(`/subjects/${subjectId}/documents`, { signal });

export function uploadDocument(subjectId: string, asset: UploadFileAsset): Promise<DocumentItem> {
  const form = new FormData();
  const mimeType = asset.mimeType || 'application/octet-stream';
  if (Platform.OS === 'web' && asset.file) {
    form.append('file', asset.file, asset.name);
  } else {
    form.append('file', {
      uri: asset.uri,
      name: asset.name,
      type: mimeType,
    } as unknown as Blob);
  }
  // Không đặt Content-Type thủ công để fetch tự sinh boundary hợp lệ cho multipart/form-data.
  return send<DocumentItem>(`/subjects/${subjectId}/documents`, {
    method: 'POST',
    body: form,
  });
}

export async function downloadDocumentBytes(documentId: string, signal?: AbortSignal): Promise<ArrayBuffer> {
  const scope = getCacheNamespace();
  const response = await apiRequest(`/api/v1/documents/${documentId}/download`, {
    headers: { Accept: '*/*' },
    signal,
  });
  if (!response.ok) {
    const body = await response.clone().json().catch(() => null);
    const problem = materialProblem(response.status, body);
    try {
      await parseResponse<void>(response);
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      throw new ApiError(problem.message ?? error.message, error.status, problem.fields, error.code);
    }
  }
  const bytes = await response.arrayBuffer();
  if (scope !== getCacheNamespace()) throw new Error('Phiên đăng nhập đã thay đổi.');
  return bytes;
}

export const deleteDocument = (documentId: string) =>
  send<void>(`/documents/${documentId}`, { method: 'DELETE' });

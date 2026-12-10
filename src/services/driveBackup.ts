import type { StereoLabBackupPayload } from '../types/chemistry';
import { clearCachedDriveToken, getCachedDriveToken } from './firebase';

const BACKUP_FILE_NAME = 'stereolab-backup.json';
const DRIVE_FILES_API = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/files';

export class DriveTokenExpiredError extends Error {
  constructor() {
    super('Google Drive access token expired. Please sign in again to resume backup.');
    this.name = 'DriveTokenExpiredError';
  }
}

export interface DriveBackupSummary {
  fileId: string;
  modifiedTime: string;
  payload: StereoLabBackupPayload;
}

async function driveFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const token = getCachedDriveToken();
  if (!token) {
    throw new DriveTokenExpiredError();
  }
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });
  if (res.status === 401) {
    clearCachedDriveToken();
    throw new DriveTokenExpiredError();
  }
  return res;
}

async function findExistingBackupFile(): Promise<{
  id: string;
  modifiedTime: string;
} | null> {
  const params = new URLSearchParams({
    spaces: 'appDataFolder',
    q: `name='${BACKUP_FILE_NAME}' and trashed=false`,
    fields: 'files(id, name, modifiedTime)',
    pageSize: '5',
  });
  const res = await driveFetch(`${DRIVE_FILES_API}?${params.toString()}`);
  if (!res.ok) {
    throw new Error(`Drive search failed (${res.status})`);
  }
  const data = await res.json();
  const files = Array.isArray(data.files) ? data.files : [];
  if (files.length === 0) return null;
  return {
    id: String(files[0].id),
    modifiedTime: String(files[0].modifiedTime || new Date().toISOString()),
  };
}

export async function checkCloudBackup(): Promise<DriveBackupSummary | null> {
  const file = await findExistingBackupFile();
  if (!file) return null;

  const res = await driveFetch(`${DRIVE_FILES_API}/${file.id}?alt=media`);
  if (!res.ok) {
    throw new Error(`Failed to download cloud backup (${res.status})`);
  }
  const payload = (await res.json()) as StereoLabBackupPayload;
  return {
    fileId: file.id,
    modifiedTime: file.modifiedTime,
    payload,
  };
}

export async function uploadCloudBackup(
  payload: StereoLabBackupPayload,
): Promise<{ fileId: string; backedUpAt: string }> {
  // Strictly strip any unexpected sensitive key fields before upload
  const cleanPayload: StereoLabBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    molecules: payload.molecules,
    scans: payload.scans,
    quizStats: payload.quizStats,
  };
  const bodyContent = JSON.stringify(cleanPayload);

  const existing = await findExistingBackupFile();
  if (existing) {
    const res = await driveFetch(
      `${DRIVE_UPLOAD_API}/${existing.id}?uploadType=media`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: bodyContent,
      },
    );
    if (!res.ok) {
      throw new Error(`Failed to update Drive backup (${res.status})`);
    }
    return {
      fileId: existing.id,
      backedUpAt: cleanPayload.exportedAt,
    };
  }

  // Create new multipart file inside appDataFolder
  const boundary = `stereolab_${Date.now()}`;
  const metadata = JSON.stringify({
    name: BACKUP_FILE_NAME,
    parents: ['appDataFolder'],
    mimeType: 'application/json',
  });
  const multipartBody = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    metadata,
    `--${boundary}`,
    'Content-Type: application/json',
    '',
    bodyContent,
    `--${boundary}--`,
  ].join('\r\n');

  const res = await driveFetch(`${DRIVE_UPLOAD_API}?uploadType=multipart`, {
    method: 'POST',
    headers: {
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartBody,
  });

  if (!res.ok) {
    throw new Error(`Failed to create Drive backup (${res.status})`);
  }
  const created = await res.json();
  return {
    fileId: String(created.id),
    backedUpAt: cleanPayload.exportedAt,
  };
}

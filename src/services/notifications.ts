import type { Env } from '../types';
import { notifyMobilePush } from './push-relay';

const SIGNALR_UPDATE_TYPE_SYNC_CIPHER_UPDATE = 0;
const SIGNALR_UPDATE_TYPE_SYNC_CIPHER_CREATE = 1;
const SIGNALR_UPDATE_TYPE_SYNC_FOLDER_DELETE = 3;
const SIGNALR_UPDATE_TYPE_SYNC_CIPHERS = 4;
export const SIGNALR_UPDATE_TYPE_SYNC_VAULT = 5;
const SIGNALR_UPDATE_TYPE_SYNC_FOLDER_CREATE = 7;
const SIGNALR_UPDATE_TYPE_SYNC_FOLDER_UPDATE = 8;
const SIGNALR_UPDATE_TYPE_SYNC_CIPHER_DELETE = 9;
const SIGNALR_UPDATE_TYPE_LOG_OUT = 11;
const SIGNALR_UPDATE_TYPE_SYNC_SEND_CREATE = 12;
const SIGNALR_UPDATE_TYPE_SYNC_SEND_UPDATE = 13;
const SIGNALR_UPDATE_TYPE_SYNC_SEND_DELETE = 14;
const SIGNALR_UPDATE_TYPE_AUTH_REQUEST = 15;
export const SIGNALR_UPDATE_TYPE_AUTH_REQUEST_RESPONSE = 16;
const SIGNALR_UPDATE_TYPE_BACKUP_RESTORE_PROGRESS = 102;

export function notifyUserVaultSync(
  env: Env,
  userId: string,
  revisionDate: string,
  contextId?: string | null
): void {
  env.waitUntil?.(notifyUserUpdate(env, userId, SIGNALR_UPDATE_TYPE_SYNC_VAULT, revisionDate, contextId ?? null, null));
}

export function notifyUserCiphersSync(
  env: Env,
  userId: string,
  revisionDate: string,
  contextId?: string | null
): void {
  env.waitUntil?.(notifyUserUpdate(env, userId, SIGNALR_UPDATE_TYPE_SYNC_CIPHERS, revisionDate, contextId ?? null, null));
}

export function notifyUserCipherCreate(
  env: Env,
  payload: {
    userId: string;
    cipherId: string;
    revisionDate: string;
    organizationId?: string | null;
    collectionIds?: string[] | null;
    contextId?: string | null;
  }
): void {
  env.waitUntil?.(notifyUserUpdate(
    env,
    payload.userId,
    SIGNALR_UPDATE_TYPE_SYNC_CIPHER_CREATE,
    payload.revisionDate,
    payload.contextId ?? null,
    null,
    {
      UserId: payload.userId,
      Id: payload.cipherId,
      OrganizationId: payload.organizationId ?? null,
      CollectionIds: Array.isArray(payload.collectionIds) ? payload.collectionIds : null,
      RevisionDate: payload.revisionDate,
    }
  ));
}

export function notifyUserCipherUpdate(
  env: Env,
  payload: {
    userId: string;
    cipherId: string;
    revisionDate: string;
    organizationId?: string | null;
    collectionIds?: string[] | null;
    contextId?: string | null;
  }
): void {
  env.waitUntil?.(notifyUserUpdate(
    env,
    payload.userId,
    SIGNALR_UPDATE_TYPE_SYNC_CIPHER_UPDATE,
    payload.revisionDate,
    payload.contextId ?? null,
    null,
    {
      UserId: payload.userId,
      Id: payload.cipherId,
      OrganizationId: payload.organizationId ?? null,
      CollectionIds: Array.isArray(payload.collectionIds) ? payload.collectionIds : null,
      RevisionDate: payload.revisionDate,
    }
  ));
}

export function notifyUserCipherDelete(
  env: Env,
  payload: {
    userId: string;
    cipherId: string;
    revisionDate: string;
    organizationId?: string | null;
    collectionIds?: string[] | null;
    contextId?: string | null;
  }
): void {
  env.waitUntil?.(notifyUserUpdate(
    env,
    payload.userId,
    SIGNALR_UPDATE_TYPE_SYNC_CIPHER_DELETE,
    payload.revisionDate,
    payload.contextId ?? null,
    null,
    {
      UserId: payload.userId,
      Id: payload.cipherId,
      OrganizationId: payload.organizationId ?? null,
      CollectionIds: Array.isArray(payload.collectionIds) ? payload.collectionIds : null,
      RevisionDate: payload.revisionDate,
    }
  ));
}

export function notifyUserFolderCreate(
  env: Env,
  payload: {
    userId: string;
    folderId: string;
    revisionDate: string;
    contextId?: string | null;
  }
): void {
  env.waitUntil?.(notifyUserUpdate(
    env,
    payload.userId,
    SIGNALR_UPDATE_TYPE_SYNC_FOLDER_CREATE,
    payload.revisionDate,
    payload.contextId ?? null,
    null,
    {
      UserId: payload.userId,
      Id: payload.folderId,
      RevisionDate: payload.revisionDate,
    }
  ));
}

export function notifyUserFolderUpdate(
  env: Env,
  payload: {
    userId: string;
    folderId: string;
    revisionDate: string;
    contextId?: string | null;
  }
): void {
  env.waitUntil?.(notifyUserUpdate(
    env,
    payload.userId,
    SIGNALR_UPDATE_TYPE_SYNC_FOLDER_UPDATE,
    payload.revisionDate,
    payload.contextId ?? null,
    null,
    {
      UserId: payload.userId,
      Id: payload.folderId,
      RevisionDate: payload.revisionDate,
    }
  ));
}

export function notifyUserFolderDelete(
  env: Env,
  payload: {
    userId: string;
    folderId: string;
    revisionDate: string;
    contextId?: string | null;
  }
): void {
  env.waitUntil?.(notifyUserUpdate(
    env,
    payload.userId,
    SIGNALR_UPDATE_TYPE_SYNC_FOLDER_DELETE,
    payload.revisionDate,
    payload.contextId ?? null,
    null,
    {
      UserId: payload.userId,
      Id: payload.folderId,
      RevisionDate: payload.revisionDate,
    }
  ));
}

export function notifyUserSendCreate(
  env: Env,
  payload: {
    userId: string;
    sendId: string;
    revisionDate: string;
    contextId?: string | null;
  }
): void {
  env.waitUntil?.(notifyUserUpdate(
    env,
    payload.userId,
    SIGNALR_UPDATE_TYPE_SYNC_SEND_CREATE,
    payload.revisionDate,
    payload.contextId ?? null,
    null,
    {
      UserId: payload.userId,
      Id: payload.sendId,
      RevisionDate: payload.revisionDate,
    }
  ));
}

export function notifyUserSendUpdate(
  env: Env,
  payload: {
    userId: string;
    sendId: string;
    revisionDate: string;
    contextId?: string | null;
  }
): void {
  env.waitUntil?.(notifyUserUpdate(
    env,
    payload.userId,
    SIGNALR_UPDATE_TYPE_SYNC_SEND_UPDATE,
    payload.revisionDate,
    payload.contextId ?? null,
    null,
    {
      UserId: payload.userId,
      Id: payload.sendId,
      RevisionDate: payload.revisionDate,
    }
  ));
}

export function notifyUserSendDelete(
  env: Env,
  payload: {
    userId: string;
    sendId: string;
    revisionDate: string;
    contextId?: string | null;
  }
): void {
  env.waitUntil?.(notifyUserUpdate(
    env,
    payload.userId,
    SIGNALR_UPDATE_TYPE_SYNC_SEND_DELETE,
    payload.revisionDate,
    payload.contextId ?? null,
    null,
    {
      UserId: payload.userId,
      Id: payload.sendId,
      RevisionDate: payload.revisionDate,
    }
  ));
}

export function notifyUserLogout(
  env: Env,
  userId: string,
  targetDeviceIdentifier?: string | null
): void {
  env.waitUntil?.(notifyUserUpdate(env, userId, SIGNALR_UPDATE_TYPE_LOG_OUT, new Date().toISOString(), null, targetDeviceIdentifier ?? null));
}

export async function getOnlineUserDevices(env: Env, userId: string): Promise<string[]> {
  if (!env.NOTIFICATIONS_HUB) return [];
  try {
    const id = env.NOTIFICATIONS_HUB.idFromName(userId);
    const stub = env.NOTIFICATIONS_HUB.get(id);
    const response = await stub.fetch('https://notifications/internal/online');
    if (!response.ok) return [];
    const body = (await response.json().catch(() => null)) as { deviceIdentifiers?: string[] } | null;
    return Array.isArray(body?.deviceIdentifiers) ? body.deviceIdentifiers.filter((value) => !!String(value || '').trim()) : [];
  } catch {
    return [];
  }
}

export async function notifyAuthRequestResponse(
  env: Env,
  userId: string,
  authRequestId: string,
  contextId?: string | null
): Promise<void> {
  if (!env.NOTIFICATIONS_HUB) return;
  try {
    const id = env.NOTIFICATIONS_HUB.idFromName(authRequestId);
    const stub = env.NOTIFICATIONS_HUB.get(id);
    await stub.fetch('https://notifications/internal/auth-request-response', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId,
        authRequestId,
        contextId: contextId || null,
      }),
    });
  } catch (error) {
    console.error('Failed to broadcast auth request response notification:', error);
  }
}

export function notifyUserAuthRequest(
  env: Env,
  userId: string,
  authRequestId: string,
  contextId?: string | null
): void {
  env.waitUntil?.(notifyUserUpdate(
    env,
    userId,
    SIGNALR_UPDATE_TYPE_AUTH_REQUEST,
    new Date().toISOString(),
    contextId ?? null,
    null,
    {
      UserId: userId,
      Id: authRequestId,
    }
  ));
}

async function notifyUserUpdate(
  env: Env,
  userId: string,
  updateType: number,
  revisionDate: string,
  contextId: string | null,
  targetDeviceIdentifier: string | null,
  payloadOverride?: Record<string, unknown> | null
): Promise<void> {
  if (!env.NOTIFICATIONS_HUB) return;
  try {
    const id = env.NOTIFICATIONS_HUB.idFromName(userId);
    const stub = env.NOTIFICATIONS_HUB.get(id);
    await stub.fetch('https://notifications/internal/notify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-NodeWarden-UserId': userId,
      },
      body: JSON.stringify({
        revisionDate,
        contextId: contextId || null,
        updateType,
        targetDeviceIdentifier: targetDeviceIdentifier || null,
        payload: payloadOverride || {
          UserId: userId,
          Date: revisionDate,
        },
      }),
    });
    await notifyMobilePush(env, {
      userId,
      updateType,
      revisionDate,
      contextId,
      payload: payloadOverride || {
        UserId: userId,
        Date: revisionDate,
      },
    });
  } catch (error) {
    console.error('Failed to broadcast realtime notification:', error);
  }
}

export async function notifyUserBackupProgress(
  env: Env,
  userId: string,
  progress: {
    operation: 'backup-restore' | 'backup-export' | 'backup-remote-run';
    source?: 'local' | 'remote';
    step: string;
    fileName: string;
    stageTitle?: string;
    stageDetail?: string;
    replaceExisting?: boolean;
    done?: boolean;
    ok?: boolean;
    error?: string | null;
    timestamp?: string;
  },
  targetDeviceIdentifier?: string | null
): Promise<void> {
  if (!env.NOTIFICATIONS_HUB) return;
  const revisionDate = progress.timestamp || new Date().toISOString();
  try {
    const id = env.NOTIFICATIONS_HUB.idFromName(userId);
    const stub = env.NOTIFICATIONS_HUB.get(id);
    await stub.fetch('https://notifications/internal/notify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-NodeWarden-UserId': userId,
      },
      body: JSON.stringify({
        revisionDate,
        contextId: null,
        updateType: SIGNALR_UPDATE_TYPE_BACKUP_RESTORE_PROGRESS,
        targetDeviceIdentifier: targetDeviceIdentifier || null,
        payload: {
          UserId: userId,
          Date: revisionDate,
          ...progress,
        },
      }),
    });
  } catch (error) {
    console.error('Failed to broadcast backup progress:', error);
  }
}

export async function notifyUserBackupRestoreProgress(
  env: Env,
  userId: string,
  progress: {
    operation: 'backup-restore';
    source: 'local' | 'remote';
    step: string;
    fileName: string;
    stageTitle?: string;
    stageDetail?: string;
    replaceExisting?: boolean;
    done?: boolean;
    ok?: boolean;
    error?: string | null;
    timestamp?: string;
  },
  targetDeviceIdentifier?: string | null
): Promise<void> {
  return notifyUserBackupProgress(env, userId, progress, targetDeviceIdentifier);
}

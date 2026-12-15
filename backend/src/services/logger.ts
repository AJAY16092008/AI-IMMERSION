import crypto from 'crypto';
import { db } from './database.js';
import type { UsageLogRecord } from '../types/index.js';

export async function recordUsage(
  userId: string,
  userName: string,
  module: UsageLogRecord['module'],
  action: string
): Promise<void> {
  try {
    await db.addUsageLog({
      id: crypto.randomUUID(),
      userId,
      userName,
      module,
      action,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[Usage Logger] Failed to log:', err);
  }
}

import { LibrarySetting, Prisma, PrismaClient, SettingValueType } from '@prisma/client';
import { prisma } from '../../database/prisma.client';
import { Role } from '../../common/constants/role.constant';
import { AppError } from '../../common/errors/app-error';
import { ErrorCode } from '../../common/errors/error-code';
import { AuditService } from '../audit-logs/audit.service';

export type DbClient = PrismaClient | Prisma.TransactionClient;

export type SettingInputValue =
  | string
  | number
  | boolean
  | Record<string, unknown>
  | unknown[];

export const SETTING_KEYS = {
  STUDENT_MAX_BOOKS: 'STUDENT_MAX_BOOKS',
  STUDENT_LOAN_DAYS: 'STUDENT_LOAN_DAYS',
  STUDENT_MAX_RENEWALS: 'STUDENT_MAX_RENEWALS',
  LECTURER_MAX_BOOKS: 'LECTURER_MAX_BOOKS',
  LECTURER_LOAN_DAYS: 'LECTURER_LOAN_DAYS',
  LECTURER_MAX_RENEWALS: 'LECTURER_MAX_RENEWALS',
  FINE_PER_DAY: 'FINE_PER_DAY',
  RESERVE_HOLD_DAYS: 'RESERVE_HOLD_DAYS',
  REMIND_BEFORE_DAYS: 'REMIND_BEFORE_DAYS',
} as const;

const POSITIVE_INTEGER_SETTING_KEYS = new Set<string>([
  SETTING_KEYS.STUDENT_MAX_BOOKS,
  SETTING_KEYS.STUDENT_LOAN_DAYS,
  SETTING_KEYS.LECTURER_MAX_BOOKS,
  SETTING_KEYS.LECTURER_LOAN_DAYS,
  SETTING_KEYS.RESERVE_HOLD_DAYS,
  SETTING_KEYS.REMIND_BEFORE_DAYS,
]);

const NON_NEGATIVE_INTEGER_SETTING_KEYS = new Set<string>([
  SETTING_KEYS.STUDENT_MAX_RENEWALS,
  SETTING_KEYS.LECTURER_MAX_RENEWALS,
  SETTING_KEYS.FINE_PER_DAY,
]);

const CACHE_TTL_MS = 60_000;

type CacheEntry = {
  record: LibrarySetting;
  expiresAt: number;
};

const settingCache = new Map<string, CacheEntry>();

async function loadSetting(key: string, tx?: DbClient): Promise<LibrarySetting> {
  // Bypass the in-memory TTL cache inside transactions to read consistent transactional state.
  if (!tx) {
    const cached = settingCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.record;
    }
  }

  const client = tx ?? prisma;
  const record = await client.librarySetting.findUnique({ where: { key } });
  if (!record) {
    throw new AppError(404, ErrorCode.NOT_FOUND, `Library setting "${key}" not found`);
  }

  if (!tx) {
    settingCache.set(key, { record, expiresAt: Date.now() + CACHE_TTL_MS });
  }

  return record;
}

function serializeAndValidateValue(
  key: string,
  valueType: SettingValueType,
  rawValue: SettingInputValue,
): string {
  if (valueType === SettingValueType.JSON) {
    if (typeof rawValue === 'string') {
      const trimmed = rawValue.trim();
      try {
        const parsed = JSON.parse(trimmed);
        return JSON.stringify(parsed);
      } catch {
        throw new AppError(400, ErrorCode.VALIDATION_ERROR, `Setting "${key}" must be valid JSON`);
      }
    }
    try {
      return JSON.stringify(rawValue);
    } catch {
      throw new AppError(400, ErrorCode.VALIDATION_ERROR, `Setting "${key}" cannot be serialized to JSON`);
    }
  }

  if (typeof rawValue === 'object' && rawValue !== null) {
    throw new AppError(
      400,
      ErrorCode.VALIDATION_ERROR,
      `Setting "${key}" expects type ${valueType}, not an object/array`,
    );
  }

  const stringValue = String(rawValue).trim();
  if (!stringValue) {
    throw new AppError(400, ErrorCode.VALIDATION_ERROR, `Setting "${key}" value cannot be empty`);
  }

  if (valueType === SettingValueType.NUMBER) {
    const num = Number(stringValue);
    if (!Number.isFinite(num) || num < 0) {
      throw new AppError(400, ErrorCode.VALIDATION_ERROR, `Setting "${key}" must be a non-negative number`);
    }
    if (POSITIVE_INTEGER_SETTING_KEYS.has(key) && (!Number.isInteger(num) || num < 1)) {
      throw new AppError(400, ErrorCode.VALIDATION_ERROR, `Setting "${key}" must be a positive integer (>= 1)`);
    }
    if (NON_NEGATIVE_INTEGER_SETTING_KEYS.has(key) && !Number.isInteger(num)) {
      throw new AppError(400, ErrorCode.VALIDATION_ERROR, `Setting "${key}" must be a non-negative integer`);
    }
  } else if (valueType === SettingValueType.BOOLEAN) {
    if (stringValue !== 'true' && stringValue !== 'false') {
      throw new AppError(400, ErrorCode.VALIDATION_ERROR, `Setting "${key}" must be "true" or "false"`);
    }
  }

  return stringValue;
}

export const SettingService = {
  /**
   * Invalidates one cached setting key or clears the entire settings cache.
   */
  clearCache(key?: string): void {
    if (key) {
      settingCache.delete(key);
    } else {
      settingCache.clear();
    }
  },

  /**
   * Reads a numeric library setting by key, optionally within an active Prisma transaction.
   */
  async getNumber(key: string, tx?: DbClient): Promise<number> {
    const record = await loadSetting(key, tx);
    const parsed = Number(record.value);
    if (!Number.isFinite(parsed)) {
      throw new AppError(500, ErrorCode.INTERNAL_ERROR, `Library setting "${key}" is not a valid number`);
    }
    return parsed;
  },

  /**
   * Reads a string library setting by key.
   */
  async getString(key: string, tx?: DbClient): Promise<string> {
    const record = await loadSetting(key, tx);
    return record.value;
  },

  /**
   * Reads a boolean library setting by key.
   */
  async getBoolean(key: string, tx?: DbClient): Promise<boolean> {
    const record = await loadSetting(key, tx);
    if (record.value === 'true') return true;
    if (record.value === 'false') return false;
    throw new AppError(500, ErrorCode.INTERNAL_ERROR, `Library setting "${key}" is not a valid boolean`);
  },

  /**
   * Reads and parses a JSON library setting by key.
   */
  async getJson<T = unknown>(key: string, tx?: DbClient): Promise<T> {
    const record = await loadSetting(key, tx);
    try {
      return JSON.parse(record.value) as T;
    } catch {
      throw new AppError(500, ErrorCode.INTERNAL_ERROR, `Library setting "${key}" is not valid JSON`);
    }
  },

  /**
   * Resolves a role-scoped numeric policy setting (e.g. `STUDENT_MAX_BOOKS`, `LECTURER_LOAN_DAYS`).
   * Non-lecturer roles fall back to the `STUDENT_*` policy tier.
   */
  async getForRole(
    role: Role | string,
    name: 'MAX_BOOKS' | 'LOAN_DAYS' | 'MAX_RENEWALS' | string,
    tx?: DbClient,
  ): Promise<number> {
    const normalizedRole = role === 'LECTURER' ? 'LECTURER' : 'STUDENT';
    const key = `${normalizedRole}_${name}`;
    return SettingService.getNumber(key, tx);
  },

  /**
   * Lists all library settings sorted alphabetically by key.
   */
  async listAll() {
    return prisma.librarySetting.findMany({
      orderBy: { key: 'asc' },
      include: {
        updatedBy: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });
  },

  /**
   * Retrieves a single library setting by key, throwing 404 if not found.
   */
  async getByKey(key: string) {
    const setting = await prisma.librarySetting.findUnique({
      where: { key },
      include: {
        updatedBy: { select: { id: true, fullName: true, email: true } },
      },
    });
    if (!setting) {
      throw new AppError(404, ErrorCode.NOT_FOUND, `Library setting "${key}" not found`);
    }
    return setting;
  },

  /**
   * Validates, updates, audits, and evicts cache for a library setting.
   */
  async updateByKey(
    key: string,
    data: { value: SettingInputValue; description?: string },
    actorUserId: string,
    ipAddress?: string,
  ) {
    const existing = await prisma.librarySetting.findUnique({ where: { key } });
    if (!existing) {
      throw new AppError(404, ErrorCode.NOT_FOUND, `Library setting "${key}" not found`);
    }

    const stringValue = serializeAndValidateValue(key, existing.valueType, data.value);

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.librarySetting.update({
        where: { key },
        data: {
          value: stringValue,
          ...(data.description !== undefined && { description: data.description }),
          updatedById: actorUserId,
        },
      });

      await AuditService.log(actorUserId, 'UPDATE_SETTING', 'LIBRARY_SETTING', key, tx, {
        details: { previousValue: existing.value, newValue: stringValue },
        ipAddress,
      });

      return result;
    });

    settingCache.delete(key);
    return updated;
  },
};

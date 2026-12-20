'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { z } from 'zod';
import {
  DEFAULT_FOREX_MARKUP_PCT,
  DEFAULT_GST_ON_MARKUP_PCT,
  formatMoneyFromUsd,
  sanitizeCurrencyConfig,
} from './currencyFormat';
import { DEFAULT_WORKLOAD_LINES } from './presets';
import { DEFAULT_USD_INR_RATE } from './pricingCatalog';
import { workloadLineSchema } from './schemas';
import type { DisplayCurrencyConfig, WorkloadLine } from './types';

export {
  DEFAULT_FOREX_MARKUP_PCT,
  DEFAULT_GST_ON_MARKUP_PCT,
  formatMoneyFromUsd,
  sanitizeCurrencyConfig,
};

const WORKLOADS_STORAGE_KEY = 'spendlens.workloads.v1';
const CURRENCY_STORAGE_KEY = 'spendlens.currency.v1';

export const DEFAULT_CURRENCY_CONFIG: DisplayCurrencyConfig = {
  currency: 'USD',
  usdInrRate: DEFAULT_USD_INR_RATE,
  forexMarkupPct: DEFAULT_FOREX_MARKUP_PCT,
  gstOnMarkupPct: DEFAULT_GST_ON_MARKUP_PCT,
};

const workloadsArraySchema = z.array(workloadLineSchema).min(1).max(20);

const currencyConfigSchema = z.object({
  currency: z.enum(['USD', 'INR']),
  usdInrRate: z.number().finite().positive().optional(),
  forexMarkupPct: z.number().finite().min(0).max(100).optional(),
  gstOnMarkupPct: z.number().finite().min(0).max(100).optional(),
});

const listeners = new Set<() => void>();

let cachedWorkloadsRaw: string | null = null;
let cachedWorkloadsSnapshot: WorkloadLine[] = DEFAULT_WORKLOAD_LINES;

let cachedCurrencyRaw: string | null = null;
let cachedCurrencySnapshot: DisplayCurrencyConfig = DEFAULT_CURRENCY_CONFIG;

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

function handleStorageEvent(event: StorageEvent): void {
  if (
    event.key === null ||
    event.key === WORKLOADS_STORAGE_KEY ||
    event.key === CURRENCY_STORAGE_KEY
  ) {
    notifyListeners();
  }
}

function subscribe(listener: () => void): () => void {
  const shouldAttach = listeners.size === 0 && typeof window !== 'undefined';
  listeners.add(listener);
  if (shouldAttach) {
    window.addEventListener('storage', handleStorageEvent);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== 'undefined') {
      window.removeEventListener('storage', handleStorageEvent);
    }
  };
}

function safeReadStorage(key: string): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWriteStorage(key: string, value: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode access errors.
  }
}

function getWorkloadsSnapshot(): WorkloadLine[] {
  const raw = safeReadStorage(WORKLOADS_STORAGE_KEY);
  if (raw === null) {
    cachedWorkloadsRaw = null;
    cachedWorkloadsSnapshot = DEFAULT_WORKLOAD_LINES;
    return cachedWorkloadsSnapshot;
  }
  if (raw === cachedWorkloadsRaw) {
    return cachedWorkloadsSnapshot;
  }

  try {
    const parsedJson: unknown = JSON.parse(raw);
    const validated = workloadsArraySchema.safeParse(parsedJson);
    cachedWorkloadsRaw = raw;
    cachedWorkloadsSnapshot = validated.success
      ? validated.data
      : DEFAULT_WORKLOAD_LINES;
  } catch {
    cachedWorkloadsRaw = raw;
    cachedWorkloadsSnapshot = DEFAULT_WORKLOAD_LINES;
  }
  return cachedWorkloadsSnapshot;
}

function getWorkloadsServerSnapshot(): WorkloadLine[] {
  return DEFAULT_WORKLOAD_LINES;
}

function getCurrencySnapshot(): DisplayCurrencyConfig {
  const raw = safeReadStorage(CURRENCY_STORAGE_KEY);
  if (raw === null) {
    cachedCurrencyRaw = null;
    cachedCurrencySnapshot = DEFAULT_CURRENCY_CONFIG;
    return cachedCurrencySnapshot;
  }
  if (raw === cachedCurrencyRaw) {
    return cachedCurrencySnapshot;
  }

  try {
    const parsedJson: unknown = JSON.parse(raw);
    const validated = currencyConfigSchema.safeParse(parsedJson);
    cachedCurrencyRaw = raw;
    cachedCurrencySnapshot = validated.success
      ? {
        currency: validated.data.currency,
        usdInrRate: validated.data.usdInrRate ?? DEFAULT_USD_INR_RATE,
        forexMarkupPct:
          validated.data.forexMarkupPct ?? DEFAULT_FOREX_MARKUP_PCT,
        gstOnMarkupPct:
          validated.data.gstOnMarkupPct ?? DEFAULT_GST_ON_MARKUP_PCT,
      }
      : DEFAULT_CURRENCY_CONFIG;
  } catch {
    cachedCurrencyRaw = raw;
    cachedCurrencySnapshot = DEFAULT_CURRENCY_CONFIG;
  }
  return cachedCurrencySnapshot;
}

function getCurrencyServerSnapshot(): DisplayCurrencyConfig {
  return DEFAULT_CURRENCY_CONFIG;
}

export function useWorkloads() {
  const lines = useSyncExternalStore(
    subscribe,
    getWorkloadsSnapshot,
    getWorkloadsServerSnapshot,
  );
  const currencyConfig = useSyncExternalStore(
    subscribe,
    getCurrencySnapshot,
    getCurrencyServerSnapshot,
  );

  const setLines = useCallback((nextLines: WorkloadLine[]) => {
    const validated = workloadsArraySchema.safeParse(nextLines);
    if (!validated.success) {
      return;
    }
    const serialized = JSON.stringify(validated.data);
    cachedWorkloadsRaw = serialized;
    cachedWorkloadsSnapshot = validated.data;
    safeWriteStorage(WORKLOADS_STORAGE_KEY, serialized);
    notifyListeners();
  }, []);

  const setCurrencyConfig = useCallback(
    (nextConfig: DisplayCurrencyConfig) => {
      const sanitized = sanitizeCurrencyConfig(nextConfig);
      const serialized = JSON.stringify(sanitized);
      cachedCurrencyRaw = serialized;
      cachedCurrencySnapshot = sanitized;
      safeWriteStorage(CURRENCY_STORAGE_KEY, serialized);
      notifyListeners();
    },
    [],
  );

  const resetToDefault = useCallback(() => {
    setLines(DEFAULT_WORKLOAD_LINES.map((line) => ({ ...line })));
  }, [setLines]);

  return {
    lines,
    setLines,
    currencyConfig,
    setCurrencyConfig,
    resetToDefault,
  };
}

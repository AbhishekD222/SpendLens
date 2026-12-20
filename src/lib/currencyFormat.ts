import { convertUsdAmount } from './costEngine';
import { DEFAULT_USD_INR_RATE } from './pricingCatalog';
import type { DisplayCurrencyConfig } from './types';

export const DEFAULT_FOREX_MARKUP_PCT = 3.5;
export const DEFAULT_GST_ON_MARKUP_PCT = 18;

export function sanitizeCurrencyConfig(
  config: DisplayCurrencyConfig,
): DisplayCurrencyConfig {
  const rate =
    typeof config.usdInrRate === 'number' &&
    Number.isFinite(config.usdInrRate) &&
    config.usdInrRate > 0
      ? config.usdInrRate
      : DEFAULT_USD_INR_RATE;
  const forexMarkupPct =
    typeof config.forexMarkupPct === 'number' &&
    Number.isFinite(config.forexMarkupPct) &&
    config.forexMarkupPct >= 0
      ? config.forexMarkupPct
      : DEFAULT_FOREX_MARKUP_PCT;
  const gstOnMarkupPct =
    typeof config.gstOnMarkupPct === 'number' &&
    Number.isFinite(config.gstOnMarkupPct) &&
    config.gstOnMarkupPct >= 0
      ? config.gstOnMarkupPct
      : DEFAULT_GST_ON_MARKUP_PCT;

  return {
    currency: config.currency,
    usdInrRate: rate,
    forexMarkupPct,
    gstOnMarkupPct,
  };
}

const USD_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const OG_USD_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const OG_INR_NUMBER_FORMATTER = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

export function formatMoneyFromUsd(
  usdAmount: number,
  config: DisplayCurrencyConfig,
): string {
  const safeUsd = Number.isFinite(usdAmount) ? usdAmount : 0;
  const safeConfig = sanitizeCurrencyConfig(config);
  const converted = convertUsdAmount(safeUsd, safeConfig);
  const safeConverted = Number.isFinite(converted) ? converted : 0;
  return safeConfig.currency === 'INR'
    ? INR_FORMATTER.format(safeConverted)
    : USD_FORMATTER.format(safeConverted);
}

/**
 * Satori-safe compact money formatter for OG images (uses "INR " prefix instead
 * of the Rupee glyph so default Satori fonts never render missing boxes).
 */
export function formatOgMoneyFromUsd(
  usdAmount: number,
  config: DisplayCurrencyConfig,
): string {
  const safeUsd = Number.isFinite(usdAmount) ? usdAmount : 0;
  const safeConfig = sanitizeCurrencyConfig(config);
  const converted = convertUsdAmount(safeUsd, safeConfig);
  const safeConverted = Number.isFinite(converted) ? converted : 0;
  if (safeConfig.currency === 'INR') {
    return `INR ${OG_INR_NUMBER_FORMATTER.format(Math.round(safeConverted))}`;
  }
  return OG_USD_FORMATTER.format(Math.round(safeConverted));
}

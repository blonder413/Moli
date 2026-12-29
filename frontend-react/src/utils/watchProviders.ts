export interface WatchProvider {
  provider_name: string;
}

export interface WatchProviderCountryResult {
  flatrate?: WatchProvider[];
}

export type WatchProvidersResults = Record<string, WatchProviderCountryResult>;

export interface ResolvedWatchProviders {
  countryCode: string;
  countryName: string;
  isPreferred: boolean;
  providers: WatchProvider[];
}

const PREFERRED_COUNTRY_ORDER = ["CO", "MX", "US"] as const;

const regionNames =
  typeof Intl !== "undefined" && "DisplayNames" in Intl
    ? new Intl.DisplayNames(["es"], { type: "region" })
    : null;

const getCountryName = (countryCode: string): string => {
  try {
    return regionNames?.of(countryCode) || countryCode;
  } catch {
    return countryCode;
  }
};

export const getWatchProviders = (
  results?: WatchProvidersResults,
): ResolvedWatchProviders | null => {
  if (!results) return null;

  for (const countryCode of PREFERRED_COUNTRY_ORDER) {
    const flatrate = results[countryCode]?.flatrate;
    if (flatrate && flatrate.length > 0) {
      return {
        countryCode,
        countryName: getCountryName(countryCode),
        isPreferred: countryCode === "CO",
        providers: flatrate,
      };
    }
  }

  for (const [countryCode, countryData] of Object.entries(results)) {
    const flatrate = countryData?.flatrate;
    if (flatrate && flatrate.length > 0) {
      return {
        countryCode,
        countryName: getCountryName(countryCode),
        isPreferred: false,
        providers: flatrate,
      };
    }
  }

  return null;
};

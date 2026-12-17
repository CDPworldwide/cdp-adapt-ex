import type { HazardProfile } from '@pac-api/client';
import { getEdgeCaseBanner, type DisclosureSummary } from './edge-case-banner.util';

describe('getEdgeCaseBanner', () => {
  const withDisclosedHazards = {
    hazards: [{ source: 'Disclosed' }] as unknown as HazardProfile[],
  };
  const withGeeHazardsOnly = {
    hazards: [{ source: 'GEE-Derived' }] as unknown as HazardProfile[],
  };

  // The enrichment for an org, with 2026 as the latest year
  const summary = (
    messageStatus: DisclosureSummary['messageStatus'],
    displayYear: number | null,
    hasEverDisclosed = true,
  ): DisclosureSummary => ({
    messageStatus,
    displayYear,
    hasEverDisclosed,
    latestDisclosingYear: 2026,
  });

  // Covers both "public 2026" and "non-public 2025, public 2026": the enrichment says None for both.
  it('public in the latest year shows no banner', () => {
    expect(getEdgeCaseBanner(withDisclosedHazards, summary('None', 2026))).toBeNull();
  });

  it('public 2025, non-public 2026 explains why 2025 is showing', () => {
    expect(getEdgeCaseBanner(withDisclosedHazards, summary('Advisory', 2025))).toEqual({
      variant: 'latest-non-public',
      params: { year: 2026, displayYear: 2025 },
    });
  });

  it('public 2025, nothing for 2026 explains why 2025 is showing', () => {
    expect(getEdgeCaseBanner(withDisclosedHazards, summary('Warning', 2025))).toEqual({
      variant: 'latest-not-disclosed',
      params: { year: 2026, displayYear: 2025 },
    });
  });

  it('never disclosed names both years', () => {
    expect(getEdgeCaseBanner(withGeeHazardsOnly, summary('Warning', null, false))).toEqual({
      variant: 'never-disclosed',
      params: { year: 2026, previousYear: 2025 },
    });
  });

  it('non-public in both years says the latest report is not public', () => {
    expect(getEdgeCaseBanner(withGeeHazardsOnly, summary('Advisory', null))).toEqual({
      variant: 'non-public',
      params: { year: 2026 },
    });
  });

  it('non-public 2025, nothing for 2026 is treated as not disclosed in 2026', () => {
    expect(getEdgeCaseBanner(withGeeHazardsOnly, summary('Warning', null))).toEqual({
      variant: 'not-disclosed',
      params: { year: 2026 },
    });
  });

  it('a public report without hazards says none were disclosed', () => {
    expect(getEdgeCaseBanner(withGeeHazardsOnly, summary('None', 2026))).toEqual({
      variant: 'no-hazards',
      params: { year: 2026 },
    });
  });

  it('shows no banner until the enrichment has loaded', () => {
    expect(getEdgeCaseBanner(withGeeHazardsOnly, null)).toBeNull();
  });
});

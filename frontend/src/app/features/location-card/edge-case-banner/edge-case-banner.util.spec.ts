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
    disclosureCase: DisclosureSummary['disclosureCase'],
    displayYear: number | null,
  ): DisclosureSummary => ({ disclosureCase, displayYear, latestDisclosingYear: 2026 });

  it('shows no banner for a public org that disclosed hazards', () => {
    expect(getEdgeCaseBanner(withDisclosedHazards, summary('public', 2026))).toBeNull();
  });

  it('says no hazards were disclosed when a public report has none of its own', () => {
    expect(getEdgeCaseBanner(withGeeHazardsOnly, summary('public', 2026))).toEqual({
      variant: 'no-hazards',
      params: { year: 2026 },
    });
  });

  it('uses the enrichment case as the banner, with the years its copy needs', () => {
    expect(getEdgeCaseBanner(withDisclosedHazards, summary('latest-non-public', 2025))).toEqual({
      variant: 'latest-non-public',
      params: { year: 2026, previousYear: 2025, displayYear: 2025 },
    });
    expect(getEdgeCaseBanner(withGeeHazardsOnly, summary('never-disclosed', null))).toEqual({
      variant: 'never-disclosed',
      params: { year: 2026, previousYear: 2025, displayYear: undefined },
    });
  });

  it('shows no banner until the enrichment has loaded', () => {
    expect(getEdgeCaseBanner(withGeeHazardsOnly, null)).toBeNull();
  });
});

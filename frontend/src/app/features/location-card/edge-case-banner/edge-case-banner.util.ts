import type { HazardProfile } from '@pac-api/client';
import type { EnrichedLocationSuggestion } from '../../../shared/services/location-suggestion';

export type EdgeCaseBannerVariant =
  | 'no-hazards'
  | 'non-public'
  | 'not-disclosed'
  | 'never-disclosed'
  // Showing an earlier public year because the latest one can't be shown.
  | 'latest-non-public'
  | 'latest-not-disclosed';

export interface EdgeCaseBanner {
  variant: EdgeCaseBannerVariant;
  params: { year?: number; previousYear?: number; displayYear?: number };
}

export interface ShownProfile {
  hazards?: HazardProfile[];
}

export type DisclosureSummary = Pick<
  EnrichedLocationSuggestion,
  'messageStatus' | 'displayYear' | 'hasEverDisclosed' | 'latestDisclosingYear'
>;

// Shared by the Hazards and Government Actions tabs so the banner copy matches.
// Driven by the enrichment (LocationEnrichmentService): `messageStatus` says what happened in the
// latest year and `displayYear` is the public year the page shows instead. No banner until the
// summary has loaded, so the page never shows one message and then switches to another.
export function getEdgeCaseBanner(
  profile: ShownProfile,
  summary: DisclosureSummary | null,
): EdgeCaseBanner | null {
  if (!summary) return null;

  const { messageStatus, displayYear, hasEverDisclosed, latestDisclosingYear: year } = summary;

  switch (messageStatus) {
    case 'None':
      return hasDisclosedHazards(profile)
        ? null
        : { variant: 'no-hazards', params: { year: displayYear ?? year } };
    case 'Advisory':
      return displayYear !== null
        ? { variant: 'latest-non-public', params: { year, displayYear } }
        : { variant: 'non-public', params: { year } };
    case 'Warning':
      if (displayYear !== null) {
        return { variant: 'latest-not-disclosed', params: { year, displayYear } };
      }
      return hasEverDisclosed
        ? { variant: 'not-disclosed', params: { year } }
        : { variant: 'never-disclosed', params: { year, previousYear: year - 1 } };
  }
}

// 'GEE-Derived' hazards are CDP's own analysis, not something the jurisdiction told us.
function hasDisclosedHazards({ hazards }: ShownProfile): boolean {
  return hazards?.some((hazard) => hazard.source !== 'GEE-Derived') ?? false;
}

// Variants where the page still shows the jurisdiction's own public disclosure (possibly an older
// year), as opposed to CDP analysis only.
const PUBLIC_DATA_VARIANTS: ReadonlySet<EdgeCaseBannerVariant> = new Set([
  'no-hazards',
  'latest-non-public',
  'latest-not-disclosed',
]);

export function showsPublicDisclosure(banner: EdgeCaseBanner | null): boolean {
  return banner === null || PUBLIC_DATA_VARIANTS.has(banner.variant);
}

import type { HazardProfile } from '@pac-api/client';
import type {
  DisclosureCase,
  EnrichedLocationSuggestion,
} from '../../../shared/services/location-suggestion';

// One banner per disclosure case from LocationEnrichmentService, plus 'no-hazards' for a public
// org whose report names no hazards of its own.
export type EdgeCaseBannerVariant = Exclude<DisclosureCase, 'public'> | 'no-hazards';

export interface EdgeCaseBanner {
  variant: EdgeCaseBannerVariant;
  params: { year?: number; previousYear?: number; displayYear?: number };
}

export interface ShownProfile {
  hazards?: HazardProfile[];
}

export type DisclosureSummary = Pick<
  EnrichedLocationSuggestion,
  'disclosureCase' | 'displayYear' | 'latestDisclosingYear'
>;

// Shared by the Hazards and Government Actions tabs so the banner copy matches.
// LocationEnrichmentService decides the case; this only picks the copy for it. No banner until
// the summary has loaded, so the page never shows one message and then switches to another.
export function getEdgeCaseBanner(
  profile: ShownProfile,
  summary: DisclosureSummary | null,
): EdgeCaseBanner | null {
  if (!summary) return null;

  const { disclosureCase, displayYear, latestDisclosingYear: year } = summary;

  if (disclosureCase === 'public') {
    return hasDisclosedHazards(profile)
      ? null
      : { variant: 'no-hazards', params: { year: displayYear ?? year } };
  }

  return {
    variant: disclosureCase,
    params: { year, previousYear: year - 1, displayYear: displayYear ?? undefined },
  };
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

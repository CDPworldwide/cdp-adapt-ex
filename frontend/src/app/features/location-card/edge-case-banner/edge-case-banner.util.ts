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
  publicStatus?: string | null;
  disclosureYear?: number | null;
  hazards?: HazardProfile[];
}

export type DisclosureSummary = Pick<
  EnrichedLocationSuggestion,
  'messageStatus' | 'hasEverDisclosed' | 'latestDisclosingYear'
>;

// Shared by the Hazards and Government Actions tabs so the banner copy matches.
// `history` covers all the org's years. It's null until loaded; we then only describe the profile.
export function getEdgeCaseBanner(
  profile: ShownProfile,
  history: DisclosureSummary | null,
): EdgeCaseBanner | null {
  const shownYear = profile.disclosureYear ?? undefined;
  const latestYear = history?.latestDisclosingYear;

  if (isPublic(profile)) {
    const olderReport = { year: latestYear, displayYear: shownYear };
    if (latestReportIsNonPublic(history)) {
      return { variant: 'latest-non-public', params: olderReport };
    }
    if (missedLatestYear(history)) return { variant: 'latest-not-disclosed', params: olderReport };
    if (!hasDisclosedHazards(profile)) {
      return { variant: 'no-hazards', params: { year: shownYear } };
    }
    return null;
  }

  if (isNonPublic(profile)) {
    return missedLatestYear(history)
      ? { variant: 'not-disclosed', params: { year: latestYear } }
      : { variant: 'non-public', params: { year: shownYear } };
  }

  if (history && !history.hasEverDisclosed) {
    const year = history.latestDisclosingYear;
    return { variant: 'never-disclosed', params: { year, previousYear: year - 1 } };
  }
  return { variant: 'not-disclosed', params: { year: shownYear } };
}

function isPublic({ publicStatus }: ShownProfile): boolean {
  return publicStatus === 'Public';
}

function isNonPublic({ publicStatus }: ShownProfile): boolean {
  return publicStatus === 'Non-Public';
}

function latestReportIsNonPublic(history: DisclosureSummary | null): boolean {
  return history?.messageStatus === 'Advisory';
}

function missedLatestYear(history: DisclosureSummary | null): boolean {
  return history?.messageStatus === 'Warning';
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

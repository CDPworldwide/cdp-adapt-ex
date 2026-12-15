import type { LocationPin } from '@pac-api/client';

export interface LocationSuggestion {
  organizationId: number;
  slug: string;
  name: string;
  country?: string;
  disclosesToCDP: boolean;
  isReportingLeader: boolean;
  year: number;
}

export interface LocationNameRecord extends LocationSuggestion {
  disclosureStatus: string | null;
  publicStatus: string | null;
}

export type LocationMessageStatus = 'None' | 'Advisory' | 'Warning';

// Where an org stands, judged on the latest disclosing year. One value per org, so every screen
// that describes the org's disclosure reads the same answer.
export type DisclosureCase =
  // Public disclosure in the latest year.
  | 'public'
  // Non-public in the latest year; an earlier public year is shown instead.
  | 'latest-non-public'
  // No disclosure in the latest year; an earlier public year is shown instead.
  | 'latest-not-disclosed'
  // Non-public in the latest year and never public.
  | 'non-public'
  // No disclosure in the latest year; disclosed before, but never publicly.
  | 'not-disclosed'
  // Never disclosed.
  | 'never-disclosed';

export interface EnrichedLocationSuggestion extends LocationNameRecord {
  displayYear: number | null;
  messageStatus: LocationMessageStatus;
  disclosureCase: DisclosureCase;
  hasEverDisclosed: boolean;
  latestDisclosingYear: number;
}

export interface LocationDetailNavigationState {
  enrichedLocation: EnrichedLocationSuggestion;
  selectedPin: LocationPin | null;
}

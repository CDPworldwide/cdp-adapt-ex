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

export interface EnrichedLocationSuggestion extends LocationNameRecord {
  displayYear: number | null;
  messageStatus: LocationMessageStatus;
  hasEverDisclosed: boolean;
  latestDisclosingYear: number;
}

export interface LocationDetailNavigationState {
  enrichedLocation: EnrichedLocationSuggestion;
  selectedPin: LocationPin | null;
}

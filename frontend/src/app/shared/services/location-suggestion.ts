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

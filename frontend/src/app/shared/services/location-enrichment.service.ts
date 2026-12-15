import { Injectable } from '@angular/core';
import type {
  DisclosureCase,
  EnrichedLocationSuggestion,
  LocationNameRecord,
} from './location-suggestion';

const DISCLOSED_STATUSES = new Set(['Submitted', 'Amended']);

@Injectable({
  providedIn: 'root',
})
export class LocationEnrichmentService {
  enrich(
    records: LocationNameRecord[],
    latestDisclosingYear: number,
  ): EnrichedLocationSuggestion[] {
    if (!Number.isInteger(latestDisclosingYear) || latestDisclosingYear <= 0) {
      throw new RangeError('Latest disclosing year must be a positive integer.');
    }

    const newerRecord = records.find((record) => record.year > latestDisclosingYear);
    if (newerRecord) {
      throw new Error(
        `Location record year ${newerRecord.year} exceeds latest disclosing year ${latestDisclosingYear}.`,
      );
    }

    if (records.length === 0) {
      return [];
    }

    const recordsByOrganization = new Map<number, LocationNameRecord[]>();

    for (const record of records) {
      const organizationRecords = recordsByOrganization.get(record.organizationId) ?? [];
      organizationRecords.push(record);
      recordsByOrganization.set(record.organizationId, organizationRecords);
    }

    return [...recordsByOrganization.values()].map((organizationRecords) =>
      this.enrichOrganization(organizationRecords, latestDisclosingYear),
    );
  }

  private enrichOrganization(
    records: LocationNameRecord[],
    latestDisclosingYear: number,
  ): EnrichedLocationSuggestion {
    const isDisclosed = (record: LocationNameRecord): boolean =>
      DISCLOSED_STATUSES.has(record.disclosureStatus ?? '');
    const isPublicDisclosure = (record: LocationNameRecord): boolean =>
      isDisclosed(record) && record.publicStatus === 'Public';

    const latestRecord = records.reduce((latest, record) =>
      record.year > latest.year ? record : latest,
    );
    const latestYearRecord = records.find((record) => record.year === latestDisclosingYear);
    const latestPublicRecord = records.find(
      (record) => record.year === latestDisclosingYear && isPublicDisclosure(record),
    );
    const mostRecentPreviousPublicRecord = records
      .filter((record) => record.year < latestDisclosingYear && isPublicDisclosure(record))
      .reduce<LocationNameRecord | undefined>(
        (latest, record) => (latest && latest.year > record.year ? latest : record),
        undefined,
      );
    const hasEverDisclosed = records.some(isDisclosed);
    const latestYearHasDisclosure = latestYearRecord ? isDisclosed(latestYearRecord) : false;

    const displayRecord = latestPublicRecord ?? mostRecentPreviousPublicRecord ?? latestRecord;
    const displayYear = latestPublicRecord?.year ?? mostRecentPreviousPublicRecord?.year ?? null;
    const messageStatus = latestPublicRecord
      ? 'None'
      : latestYearHasDisclosure
        ? 'Advisory'
        : 'Warning';

    const disclosureCase = this.disclosureCase(
      Boolean(latestPublicRecord),
      latestYearHasDisclosure,
      Boolean(mostRecentPreviousPublicRecord),
      hasEverDisclosed,
    );

    return {
      ...displayRecord,
      displayYear,
      messageStatus,
      disclosureCase,
      hasEverDisclosed,
      latestDisclosingYear,
    };
  }

  private disclosureCase(
    publicInLatestYear: boolean,
    disclosedInLatestYear: boolean,
    publicInEarlierYear: boolean,
    hasEverDisclosed: boolean,
  ): DisclosureCase {
    if (publicInLatestYear) return 'public';
    if (disclosedInLatestYear) return publicInEarlierYear ? 'latest-non-public' : 'non-public';
    if (publicInEarlierYear) return 'latest-not-disclosed';
    return hasEverDisclosed ? 'not-disclosed' : 'never-disclosed';
  }
}

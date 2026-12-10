import { Injectable, inject } from '@angular/core';
import { Observable, from, map, catchError, of } from 'rxjs';
import {
  getLocationApiV1LocationsLocationNameGet,
  getLocationByOrgIdApiV1LocationsIdOrganizationIdGet,
  getAllLocationNamesApiV1LocationsNamesGet,
  type LocationNamesResponse,
} from '@pac-api/client';
import type { LocationProfile, LocationResponse } from '@pac-api/client';
import type {
  EnrichedLocationSuggestion,
  LocationNameRecord,
  LocationSuggestion,
} from './location-suggestion';
import { createApiClient } from './api-client';
import { LanguageService } from './language.service';
import { normalizeTranslationLanguage } from './translation-language.util';
import {
  buildOrganizationSlugSegment,
  extractOrganizationIdFromRouteSegment,
} from '../utils/org-slug.util';
import { LocationEnrichmentService } from './location-enrichment.service';

@Injectable({
  providedIn: 'root',
})
export class LocationService {
  private client = createApiClient();
  private languageService = inject(LanguageService);
  private locationEnrichmentService = inject(LocationEnrichmentService);

  getLocation(locationName: string): Observable<LocationProfile> {
    return from(
      getLocationApiV1LocationsLocationNameGet({
        client: this.client,
        path: { location_name: locationName },
        query: this.locationTranslationQuery(),
      }),
    ).pipe(
      map((response) => {
        const result = response as { data?: LocationResponse; error?: unknown };
        if (result.error) {
          throw result;
        }
        return result.data!.location as LocationProfile;
      }),
    );
  }

  getLocationByOrganizationId(
    organizationId: string,
    disclosingYear?: number,
  ): Observable<LocationProfile> {
    const normalizedOrganizationId = extractOrganizationIdFromRouteSegment(organizationId);
    if (!normalizedOrganizationId) {
      throw new Error(`Invalid organization ID: ${organizationId}`);
    }

    return from(
      getLocationByOrgIdApiV1LocationsIdOrganizationIdGet({
        client: this.client,
        path: { organization_id: Number(normalizedOrganizationId) },
        query: {
          ...this.locationTranslationQuery(),
          ...(disclosingYear === undefined ? {} : { disclosing_year: disclosingYear }),
        },
      } as unknown as Parameters<typeof getLocationByOrgIdApiV1LocationsIdOrganizationIdGet>[0]),
    ).pipe(
      map((response) => {
        const result = response as { data?: LocationResponse; error?: unknown };
        if (result.error) {
          throw result;
        }
        return result.data!.location as LocationProfile;
      }),
    );
  }

  getAllLocationNames(): Observable<LocationSuggestion[]> {
    return this.getAllLocationNameRecords().pipe(
      map((records) => this.keepMostRecentLocationPerOrganization(records)),
    );
  }

  getEnrichedLocationNames(latestDisclosingYear: number): Observable<EnrichedLocationSuggestion[]> {
    return this.getAllLocationNameRecords().pipe(
      map((records) => this.locationEnrichmentService.enrich(records, latestDisclosingYear)),
    );
  }

  getAllLocationNameRecords(): Observable<LocationNameRecord[]> {
    return from(
      getAllLocationNamesApiV1LocationsNamesGet({
        client: this.client,
      }),
    ).pipe(
      map((response) => {
        if (response.error) {
          throw response.error;
        }

        return (response.data as LocationNamesResponse).locations.flatMap((location) => {
          if (!location.name) {
            return [];
          }

          return [
            {
              organizationId: location.id,
              slug: buildOrganizationSlugSegment(location.id, location.name, location.country),
              name: location.name,
              country: location.country?.trim() || undefined,
              disclosureStatus: location.disclosure_status ?? null,
              publicStatus: location.public_status ?? null,
              // `disclosure_status` is "Submitted" if the jurisdiction returned
              // a questionnaire this cycle, or "Amended" if they updated a
              // prior submission. Both count as disclosers. Anything else
              // (including "non-disclosed" or NULL) is treated as a non-discloser.
              disclosesToCDP: ['Submitted', 'Amended'].includes(location.disclosure_status ?? ''),
              isReportingLeader: location.is_reporting_leader ?? false,
              year: location.disclosing_year,
            },
          ];
        });
      }),
      catchError((error) => {
        console.error('Error fetching location names:', error);
        return of([]);
      }),
    );
  }

  private keepMostRecentLocationPerOrganization(
    records: LocationNameRecord[],
  ): LocationNameRecord[] {
    const mostRecentByOrganization = new Map<number, LocationNameRecord>();
    for (const record of records) {
      const current = mostRecentByOrganization.get(record.organizationId);
      if (!current || record.year > current.year) {
        mostRecentByOrganization.set(record.organizationId, record);
      }
    }

    return [...mostRecentByOrganization.values()];
  }

  private locationTranslationQuery(): { target_language: string } {
    return {
      target_language: normalizeTranslationLanguage(this.languageService.currentLang()),
    };
  }
}

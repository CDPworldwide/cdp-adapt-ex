import { Injectable, inject } from '@angular/core';
import { Observable, from, map, catchError, of } from 'rxjs';
import {
  getLocationApiV1LocationsLocationNameGet,
  getLocationByOrgIdApiV1LocationsIdOrganizationIdGet,
  getAllLocationNamesApiV1LocationsNamesGet,
  type LocationNamesResponse,
} from '@pac-api/client';
import type { LocationProfile, LocationResponse } from '@pac-api/client';
import type { EnrichedLocationSuggestion, LocationNameRecord } from './location-suggestion';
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

  getEnrichedLocationNames(): Observable<EnrichedLocationSuggestion[]> {
    return this.getLocationNamesResponse().pipe(
      map(({ locations, latestDisclosingYear }) => {
        const records = this.toLocationNameRecords(locations);
        if (latestDisclosingYear == null) {
          if (records.length > 0) {
            throw new Error('Location records were returned without a latest disclosing year.');
          }
          return [];
        }

        return this.locationEnrichmentService.enrich(records, latestDisclosingYear);
      }),
    );
  }

  getAllLocationNameRecords(): Observable<LocationNameRecord[]> {
    return this.getLocationNamesResponse().pipe(
      map(({ locations }) => this.toLocationNameRecords(locations)),
    );
  }

  private getLocationNamesResponse(): Observable<LocationNamesResponse> {
    return from(
      getAllLocationNamesApiV1LocationsNamesGet({
        client: this.client,
      }),
    ).pipe(
      map((response) => {
        if (response.error) {
          throw response.error;
        }

        return response.data as LocationNamesResponse;
      }),
      catchError((error) => {
        console.error('Error fetching location names:', error);
        return of({ locations: [], latestDisclosingYear: null });
      }),
    );
  }

  private toLocationNameRecords(
    locations: LocationNamesResponse['locations'],
  ): LocationNameRecord[] {
    return locations.flatMap((location) => {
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
          // Both "Submitted" and "Amended" are disclosures; all other statuses
          // are treated as non-disclosures.
          disclosesToCDP: ['Submitted', 'Amended'].includes(location.disclosure_status ?? ''),
          isReportingLeader: location.is_reporting_leader ?? false,
          year: location.disclosing_year,
        },
      ];
    });
  }

  private locationTranslationQuery(): { target_language: string } {
    return {
      target_language: normalizeTranslationLanguage(this.languageService.currentLang()),
    };
  }
}

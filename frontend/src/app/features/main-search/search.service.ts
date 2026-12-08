import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { LocationService } from '../../shared/services/location.service';
import type { LocationProfile } from '@pac-api/client';

// Re-export LocationProfile as LocationData for backwards compatibility
export type LocationData = LocationProfile;

@Injectable({
  providedIn: 'root',
})
export class SearchService {
  constructor(private locationService: LocationService) {}

  searchLocation(query: string): Observable<LocationData & { disclosureYear: number }> {
    return this.locationService.getLocation(query).pipe(
      map((location) => {
        if (location.disclosureYear == null) {
          throw new Error('Location search response is missing its disclosure year.');
        }
        return { ...location, disclosureYear: location.disclosureYear };
      }),
    );
  }

  searchLocationByOrganizationId(
    organizationId: number,
    disclosingYear: number,
  ): Observable<LocationData> {
    return this.locationService.getLocationByOrganizationId(String(organizationId), disclosingYear);
  }
}

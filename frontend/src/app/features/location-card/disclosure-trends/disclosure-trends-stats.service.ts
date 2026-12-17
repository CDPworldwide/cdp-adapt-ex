import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { STATIC_DISCLOSURE_TRENDS, type DisclosureTrendsSummary } from './disclosure-trends.stats';

/**
 * Provides dataset-wide disclosure trends for the homepage.
 */
@Injectable({ providedIn: 'root' })
export class DisclosureTrendsStatsService {
  getSummary(year: number): Observable<DisclosureTrendsSummary> {
    const summary = STATIC_DISCLOSURE_TRENDS[year];
    if (!summary) {
      throw new Error(`Static disclosure trends are not available for ${year}.`);
    }
    return of(summary);
  }
}

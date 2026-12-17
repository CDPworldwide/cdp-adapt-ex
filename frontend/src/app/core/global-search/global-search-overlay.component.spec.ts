import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslateLoader, TranslateModule } from '@ngx-translate/core';
import { Observable, of } from 'rxjs';
import { Router } from '@angular/router';
import { SearchService } from '../../features/main-search/search.service';
import { LocationService } from '../../shared/services/location.service';
import { LocationSuggestion } from '../../shared/services/location-suggestion';
import { AnalyticsService } from '../analytics/analytics.service';
import { GlobalSearchOverlayComponent } from './global-search-overlay.component';
import { GlobalSearchService } from './global-search.service';

class EmptyTranslateLoader implements TranslateLoader {
  getTranslation(): Observable<any> {
    return of({});
  }
}

describe('GlobalSearchOverlayComponent', () => {
  let fixture: ComponentFixture<GlobalSearchOverlayComponent>;
  let component: GlobalSearchOverlayComponent;
  let locationService: jasmine.SpyObj<LocationService>;
  let router: jasmine.SpyObj<Router>;

  const suggestions: LocationSuggestion[] = [
    {
      organizationId: 101,
      slug: '101-london-united-kingdom',
      name: 'London',
      country: 'United Kingdom',
      disclosesToCDP: true,
      isReportingLeader: false,
      year: 2025,
    },
  ];

  beforeEach(async () => {
    locationService = jasmine.createSpyObj<LocationService>('LocationService', [
      'getAllLocationNames',
    ]);
    locationService.getAllLocationNames.and.returnValue(of(suggestions));
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [
        GlobalSearchOverlayComponent,
        TranslateModule.forRoot({
          loader: { provide: TranslateLoader, useClass: EmptyTranslateLoader },
        }),
      ],
      providers: [
        { provide: LocationService, useValue: locationService },
        {
          provide: SearchService,
          useValue: jasmine.createSpyObj<SearchService>('SearchService', ['searchLocation']),
        },
        {
          provide: AnalyticsService,
          useValue: jasmine.createSpyObj<AnalyticsService>('AnalyticsService', ['capture']),
        },
        { provide: Router, useValue: router },
        GlobalSearchService,
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GlobalSearchOverlayComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('navigates from a suggestion with its disclosure year', () => {
    component.onSearch('London');

    expect(router.navigate).toHaveBeenCalledOnceWith(['/org', 101], {
      queryParams: { disclosing_year: 2025 },
    });
  });
});

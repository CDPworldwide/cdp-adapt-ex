import { Component, Input } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { MainSearchComponent } from './main-search';
import { SearchService } from './search.service';
import { MapSelectionService } from './map-selection.service';
import { LocationService } from '../../shared/services/location.service';
import { environment } from '@env/environment';
import { STATIC_DISCLOSURE_TRENDS } from '../location-card/disclosure-trends/disclosure-trends.stats';
import { TranslateModule, TranslateLoader, TranslateService } from '@ngx-translate/core';
import { firstValueFrom, of, throwError, Observable, Subject, skip, take } from 'rxjs';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { Maps } from '../maps/maps';
import { AnalyticsService } from '../../core/analytics/analytics.service';
import type {
  EnrichedLocationSuggestion,
  LocationSuggestion,
} from '../../shared/services/location-suggestion';

class FakeLoader implements TranslateLoader {
  getTranslation(): Observable<any> {
    return of({
      homepage: {
        hero: {
          notFound: "Sorry, we couldn't find {{location}}",
          notFoundExplanation: 'Explanation text',
          trySearchingAgain: 'Try searching again',
          goBack: 'Go back',
          disclosesToCdp: 'Jurisdiction disclosed through CDP in {{previousYear}} or {{year}}',
          noDisclosures: 'Jurisdiction did not disclose in {{previousYear}} or {{year}}',
        },
      },
    });
  }
}

@Component({
  selector: 'app-maps',
  standalone: true,
  template: '',
})
class StubMapsComponent {
  @Input() categoryFilter: 'all' | 'cities' | 'states-regions' = 'all';
}

describe('MainSearchComponent', () => {
  let component: MainSearchComponent;
  let fixture: ComponentFixture<MainSearchComponent>;
  let mockSearchService: jasmine.SpyObj<SearchService>;
  let mockLocationService: jasmine.SpyObj<LocationService>;
  let mockRouter: jasmine.SpyObj<Router>;
  let mockAnalyticsService: jasmine.SpyObj<AnalyticsService>;
  let translate: TranslateService;
  const MOCK_LOCATION_DATA = {
    organizationId: 101,
    name: 'London',
    countryName: 'United Kingdom',
    disclosureYear: 2025,
    lat: 51.5074,
    lng: -0.1278,
    hazards: {
      statistics: {
        populationExposedValue: null,
        populationExposedPercentage: null,
        gdpAtRiskValue: null,
        gdpAtRiskPercentage: null,
        gdpAtRiskCurrencyCode: null,
        vulnerableSectors: [],
      },
      hazards: [],
    },
    governmentActions: {
      goals: [],
      actions: [],
      projects: [],
    },
    solutions: {
      solutions: {},
    },
  } as any;

  const withEnrichment = (
    suggestions: LocationSuggestion[],
    latestDisclosingYear = 2025,
  ): EnrichedLocationSuggestion[] =>
    suggestions.map((suggestion) => ({
      ...suggestion,
      disclosureStatus: suggestion.disclosesToCDP ? 'Submitted' : 'Non-Disclosed',
      publicStatus: suggestion.disclosesToCDP ? 'Public' : 'GEE-Derived',
      displayYear: suggestion.disclosesToCDP ? suggestion.year : null,
      messageStatus: suggestion.disclosesToCDP ? 'None' : 'Warning',
      hasEverDisclosed: suggestion.disclosesToCDP,
      latestDisclosingYear,
    }));

  const MOCK_SUGGESTIONS = withEnrichment([
    {
      organizationId: 101,
      slug: '101-london-united-kingdom',
      name: 'London',
      country: 'United Kingdom',
      disclosesToCDP: true,
      isReportingLeader: false,
      year: 2025,
    },
    {
      organizationId: 102,
      slug: '102-los-angeles-united-states',
      name: 'Los Angeles',
      country: 'United States',
      disclosesToCDP: false,
      isReportingLeader: false,
      year: 2025,
    },
    {
      organizationId: 103,
      slug: '103-vegas-united-states',
      name: 'Vegas',
      country: 'United States',
      disclosesToCDP: true,
      isReportingLeader: false,
      year: 2025,
    },
  ]);

  const recreateComponent = () => {
    fixture.destroy();
    fixture = TestBed.createComponent(MainSearchComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  beforeEach(async () => {
    mockSearchService = jasmine.createSpyObj('SearchService', [
      'searchLocation',
      'searchLocationByOrganizationId',
    ]);
    mockLocationService = jasmine.createSpyObj('LocationService', ['getEnrichedLocationNames']);
    mockRouter = jasmine.createSpyObj('Router', [
      'navigate',
      'createUrlTree',
      'serializeUrl',
      'isActive',
    ]);
    (mockRouter as any).events = of();
    mockRouter.createUrlTree.and.returnValue({} as any);
    mockRouter.serializeUrl.and.returnValue('');
    mockRouter.isActive.and.returnValue(false);
    mockAnalyticsService = jasmine.createSpyObj('AnalyticsService', ['capture']);

    await TestBed.configureTestingModule({
      imports: [
        MainSearchComponent,
        StubMapsComponent,
        TranslateModule.forRoot({
          loader: { provide: TranslateLoader, useClass: FakeLoader },
        }),
        HttpClientTestingModule,
      ],
      providers: [
        { provide: SearchService, useValue: mockSearchService },
        { provide: LocationService, useValue: mockLocationService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: {} },
        { provide: AnalyticsService, useValue: mockAnalyticsService },
      ],
    })
      .overrideComponent(MainSearchComponent, {
        remove: { imports: [Maps] },
        add: { imports: [StubMapsComponent] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(MainSearchComponent);
    component = fixture.componentInstance;
    translate = TestBed.inject(TranslateService);
    translate.use('en');
    // mock location names
    mockLocationService.getEnrichedLocationNames.and.returnValue(of(MOCK_SUGGESTIONS));
    fixture.detectChanges();
  });

  it('should create and load location names', () => {
    expect(component).toBeTruthy();
    expect(mockLocationService.getEnrichedLocationNames).toHaveBeenCalled();
    expect(component.allLocations).toEqual(MOCK_SUGGESTIONS);
  });

  it('names the latest disclosure year and the one before it in the suggestions legend', () => {
    fixture.detectChanges();
    const legend = (fixture.nativeElement as HTMLElement).querySelector(
      '[data-testid="suggestions-legend"]',
    );
    expect(component.legendYears).toEqual({ year: 2025, previousYear: 2024 });
    expect(legend?.textContent).toContain('disclosed through CDP in 2024 or 2025');
    expect(legend?.textContent).toContain('did not disclose in 2024 or 2025');
    expect(legend?.textContent).not.toContain('{{');
  });

  // The names request falls back to no locations and no latest year when it fails.
  it('hides the suggestions legend when location names fail to load', () => {
    mockLocationService.getEnrichedLocationNames.and.returnValue(of([]));
    recreateComponent();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('[data-testid="suggestions-legend"]')).toBeNull();
    expect(compiled.textContent).not.toContain('{{');
  });

  it('loads the disclosure trends summary for its configured year', async () => {
    const summary = await firstValueFrom(component.disclosureTrendsSummary);
    const expectedSummary = STATIC_DISCLOSURE_TRENDS[environment.disclosureTrendsSummaryYear];

    expect(component.disclosureTrendsYear).toBe(environment.disclosureTrendsSummaryYear);
    if (!expectedSummary) {
      throw new Error('Configured disclosure trends summary year has no static data.');
    }
    expect(summary).toEqual(expectedSummary);
  });

  it('loads map pin details by ID and enriched display year', () => {
    mockSearchService.searchLocationByOrganizationId.and.returnValue(of(MOCK_LOCATION_DATA));
    const mapSelectionService = TestBed.inject(MapSelectionService);

    mapSelectionService.selectLocation({
      organizationId: 101,
      disclosingYear: 2024,
      name: 'London',
      lat: 51.5074,
      lng: -0.1278,
    });
    expect(mockSearchService.searchLocationByOrganizationId).toHaveBeenCalledOnceWith(101, 2025);
    expect(component.selectedLocationData).toEqual(MOCK_LOCATION_DATA);

    mapSelectionService.clearSelection();
    expect(component.selectedLocationData).toBeNull();
    expect(component.isLoadingHazardData).toBeFalse();
    expect(component.totalHazardsCount).toBe(0);

    expect(mockSearchService.searchLocationByOrganizationId).toHaveBeenCalledTimes(1);
    expect(mockSearchService.searchLocation).not.toHaveBeenCalled();
    expect(component.isLoadingHazardData).toBeFalse();
  });

  it('does not request location details for a pin with a null display year', () => {
    const mapSelectionService = TestBed.inject(MapSelectionService);

    mapSelectionService.selectLocation({
      organizationId: 102,
      disclosingYear: 2025,
      name: 'Los Angeles',
      lat: 34.0522,
      lng: -118.2437,
    });

    expect(component.selectedEnrichedLocation?.displayYear).toBeNull();
    expect(mockSearchService.searchLocationByOrganizationId).not.toHaveBeenCalled();
    expect(component.isLoadingHazardData).toBeFalse();
  });

  it('does not display the previous location data while a new pin is loading', () => {
    const nextLocationData$ = new Subject<any>();
    mockSearchService.searchLocationByOrganizationId.and.returnValues(
      of(MOCK_LOCATION_DATA),
      nextLocationData$,
    );
    const mapSelectionService = TestBed.inject(MapSelectionService);

    mapSelectionService.selectLocation({
      organizationId: 101,
      disclosingYear: 2025,
      name: 'London',
      lat: 51.5074,
      lng: -0.1278,
    });
    expect(component.selectedLocationData).toEqual(MOCK_LOCATION_DATA);

    mapSelectionService.selectLocation({
      organizationId: 103,
      disclosingYear: 2024,
      name: 'Vegas',
      lat: 36.1699,
      lng: -115.1398,
    });

    expect(component.selectedLocationData).toBeNull();
    expect(component.selectedLocationDisplay?.name).toBe('Vegas');
    expect(component.isLoadingHazardData).toBeTrue();

    nextLocationData$.next({
      ...MOCK_LOCATION_DATA,
      organizationId: 103,
      name: 'Vegas',
      lat: 36.1699,
      lng: -115.1398,
    });

    expect(component.selectedLocationData?.name).toBe('Vegas');
    expect(component.isLoadingHazardData).toBeFalse();
  });

  it('navigates from a map pin using its ID and disclosure year', () => {
    const selectedPin = {
      organizationId: 101,
      disclosingYear: 2024,
      name: 'London',
      lat: 51.5074,
      lng: -0.1278,
    };
    component.selectedLocation = selectedPin;
    component.selectedLocationData = {
      ...MOCK_LOCATION_DATA,
      disclosureYear: 2024,
    };

    component.goToLocationDetails();

    expect(mockRouter.navigate).toHaveBeenCalledWith(['/org', '101-london-united-kingdom'], {
      queryParams: { display_year: 2025, disclosing_year: 2025 },
      state: {
        enrichedLocation: MOCK_SUGGESTIONS[0],
        selectedPin,
      },
    });
    expect(mockAnalyticsService.capture).toHaveBeenCalledWith('search_location_selected', {
      location_id: 101,
      location_name: 'London',
      country: 'United Kingdom',
      source: 'map_pin',
    });
  });

  it('passes a null display year to the details page without a disclosure year query', () => {
    const selectedPin = {
      organizationId: 102,
      disclosingYear: 2025,
      name: 'Los Angeles',
      lat: 34.0522,
      lng: -118.2437,
    };
    component.selectedLocation = selectedPin;

    component.goToLocationDetails();

    expect(mockRouter.navigate).toHaveBeenCalledWith(['/org', '102-los-angeles-united-states'], {
      queryParams: { display_year: 'null' },
      state: {
        enrichedLocation: MOCK_SUGGESTIONS[1],
        selectedPin,
      },
    });
  });

  it('should render the search input', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('input[type="text"]')).toBeTruthy();
  });

  describe('Autocomplete', () => {
    it('should filter location names based on input', () => {
      let suggestions: string[] = [];
      component.filteredLocations.pipe(skip(1), take(1)).subscribe((opts) => {
        suggestions = opts.map((o) => o.name);
      });

      component.searchControl.setValue('Lo');

      expect(suggestions).toEqual(['London', 'Los Angeles']);
    });

    it('should return correct result with a typo in search', () => {
      let suggestions: string[] = [];
      component.filteredLocations.pipe(skip(1), take(1)).subscribe((opts) => {
        suggestions = opts.map((o) => o.name);
      });

      component.searchControl.setValue('Londo');

      expect(suggestions).toEqual(['London']);
    });

    it('should be case-insensitive', () => {
      let suggestions: string[] = [];
      component.filteredLocations.pipe(skip(1), take(1)).subscribe((opts) => {
        suggestions = opts.map((o) => o.name);
      });

      component.searchControl.setValue('london');

      expect(suggestions).toEqual(['London']);
    });

    it('should return all locations for empty search', () => {
      let suggestions: string[] = [];
      component.filteredLocations.pipe(take(1)).subscribe((opts) => {
        suggestions = opts.map((o) => o.name);
      });

      // Empty-state order is randomized; assert set, not order.
      // (MOCK_SUGGESTIONS < MAX_SUGGESTIONS so all survive the slice.)
      expect([...suggestions].sort()).toEqual(['London', 'Los Angeles', 'Vegas']);
    });

    it('should update empty-state suggestions when locations load after init', fakeAsync(() => {
      const suggestions$ = new Subject<EnrichedLocationSuggestion[]>();
      mockLocationService.getEnrichedLocationNames.and.returnValue(suggestions$);
      recreateComponent();

      let suggestions: string[] = [];
      component.filteredLocations.subscribe((opts) => {
        suggestions = opts.map((option) => option.name);
      });

      tick();
      expect(suggestions).toEqual([]);

      suggestions$.next(MOCK_SUGGESTIONS);
      tick();

      // See note above — empty-state order is randomized.
      expect([...suggestions].sort()).toEqual(['London', 'Los Angeles', 'Vegas']);
    }));

    it('should return no results for irrelevant query', () => {
      let suggestions: any[] = [];
      component.filteredLocations.pipe(skip(1), take(1)).subscribe((opts) => {
        suggestions = opts;
      });

      component.searchControl.setValue('xyz');

      expect(suggestions).toEqual([]);
    });

    it('should preserve Federal District aliases for Mexico City and Brazil suggestions', fakeAsync(() => {
      const federalDistrictSuggestions = [
        {
          organizationId: 31172,
          slug: '31172-mexico-city-mexico',
          name: 'Mexico City',
          country: 'Mexico',
          disclosesToCDP: true,
          isReportingLeader: false,
          year: 2025,
        },
        {
          organizationId: 50353,
          slug: '50353-distrito-federal-brasil-brazil',
          name: 'Distrito Federal, Brasil',
          country: 'Brazil',
          disclosesToCDP: true,
          isReportingLeader: false,
          year: 2025,
        },
        {
          organizationId: 50354,
          slug: '50354-distrito-federal-brasilia-brazil',
          name: 'Distrito Federal, Brasília',
          country: 'Brazil',
          disclosesToCDP: true,
          isReportingLeader: false,
          year: 2025,
        },
      ];
      mockLocationService.getEnrichedLocationNames.and.returnValue(
        of(withEnrichment(federalDistrictSuggestions)),
      );

      recreateComponent();

      let suggestions: string[] = [];
      component.filteredLocations.subscribe((opts) => {
        suggestions = opts.map((option) => option.name);
      });

      component.searchControl.setValue('Federal District');
      tick();

      expect(suggestions).toContain('Mexico City');
      expect(suggestions).toContain('Distrito Federal, Brasil');
      expect(suggestions).toContain('Distrito Federal, Brasília');

      component.searchControl.setValue('Federal District, Mexico');
      tick();

      expect(suggestions).toContain('Mexico City');

      component.searchControl.setValue('Distrito Federal');
      tick();

      expect(suggestions).toContain('Mexico City');
      expect(suggestions).toContain('Distrito Federal, Brasil');
      expect(suggestions).toContain('Distrito Federal, Brasília');
    }));

    it('should limit the number of suggestions to 5', fakeAsync(() => {
      const manySuggestions = [
        {
          organizationId: 201,
          slug: '201-paris-france',
          name: 'Paris',
          country: 'France',
          disclosesToCDP: true,
          isReportingLeader: false,
          year: 2025,
        },
        {
          organizationId: 202,
          slug: '202-perth-australia',
          name: 'Perth',
          country: 'Australia',
          disclosesToCDP: false,
          isReportingLeader: false,
          year: 2025,
        },
        {
          organizationId: 203,
          slug: '203-porto-portugal',
          name: 'Porto',
          country: 'Portugal',
          disclosesToCDP: true,
          isReportingLeader: false,
          year: 2025,
        },
        {
          organizationId: 204,
          slug: '204-prague-czechia',
          name: 'Prague',
          country: 'Czechia',
          disclosesToCDP: false,
          isReportingLeader: false,
          year: 2025,
        },
        {
          organizationId: 205,
          slug: '205-phoenix-united-states',
          name: 'Phoenix',
          country: 'United States',
          disclosesToCDP: true,
          isReportingLeader: false,
          year: 2025,
        },
        {
          organizationId: 206,
          slug: '206-portland-united-states',
          name: 'Portland',
          country: 'United States',
          disclosesToCDP: true,
          isReportingLeader: false,
          year: 2025,
        },
      ];
      mockLocationService.getEnrichedLocationNames.and.returnValue(
        of(withEnrichment(manySuggestions)),
      );

      recreateComponent();

      let suggestions: any[] = [];
      component.filteredLocations.subscribe((opts) => {
        suggestions = opts;
      });

      component.searchControl.setValue('p');
      tick();

      expect(suggestions.length).toBe(5);
    }));

    it('should move the active suggestion with arrow keys', () => {
      component.searchControl.setValue('Lo');
      fixture.detectChanges();

      component.onSearchKeydown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      expect(component.activeSuggestionIndex).toBe(0);

      component.onSearchKeydown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      expect(component.activeSuggestionIndex).toBe(1);

      component.onSearchKeydown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      expect(component.activeSuggestionIndex).toBe(0);

      component.onSearchKeydown(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
      expect(component.activeSuggestionIndex).toBe(1);
    });

    it('should select the active suggestion when Enter is pressed', () => {
      component.searchControl.setValue('Lo');
      fixture.detectChanges();

      component.onSearchKeydown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      component.onSearchKeydown(new KeyboardEvent('keydown', { key: 'Enter' }));

      expect(mockRouter.navigate).toHaveBeenCalledWith(['/org', '101-london-united-kingdom'], {
        queryParams: { display_year: 2025, disclosing_year: 2025 },
        state: { enrichedLocation: MOCK_SUGGESTIONS[0], selectedPin: null },
      });
    });

    it('should select the first visible suggestion when Enter is pressed without an active suggestion', () => {
      component.searchControl.setValue('Lo');
      fixture.detectChanges();

      component.onSearchKeydown(new KeyboardEvent('keydown', { key: 'Enter' }));

      expect(mockRouter.navigate).toHaveBeenCalledWith(['/org', '101-london-united-kingdom'], {
        queryParams: { display_year: 2025, disclosing_year: 2025 },
        state: { enrichedLocation: MOCK_SUGGESTIONS[0], selectedPin: null },
      });
    });
  });

  describe('Search Functionality', () => {
    it('uses the enriched organization record after a free-text lookup', () => {
      mockSearchService.searchLocation.and.returnValue(
        of({ ...MOCK_LOCATION_DATA, disclosureYear: 2024 }),
      );

      component.searchControl.setValue('Old London');
      component.onSearch();

      expect(mockSearchService.searchLocation).toHaveBeenCalledOnceWith('Old London');
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/org', '101-london-united-kingdom'], {
        queryParams: { display_year: 2025, disclosing_year: 2025 },
        state: { enrichedLocation: MOCK_SUGGESTIONS[0], selectedPin: null },
      });
    });

    it('should display error dropdown when search fails', () => {
      mockSearchService.searchLocation.and.returnValue(throwError(() => new Error('Not Found')));

      component.searchControl.setValue('Unknown City');
      component.onSearch();
      fixture.detectChanges();

      expect(component.isNotFound).toBeTrue();
      const compiled = fixture.nativeElement as HTMLElement;
      // The not-found message renders in the big-text style — pick the
      // span that carries both .text-cdp-purple and .font-light to skip the
      // (also-purple) close icon next to it.
      const errorMessage = compiled.querySelector('span.text-cdp-purple.font-light');
      expect(errorMessage?.textContent).toContain("Sorry, we couldn't find Unknown City");
    });

    it('should show the not-found close icon when location is not found', () => {
      component.isNotFound = true;
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      // The not-found state renders a button with a leading mat-icon "close".
      const button = compiled.querySelector(
        'button[aria-label^="Sorry"]',
      ) as HTMLButtonElement | null;
      const icon = button?.querySelector('mat-icon');
      expect(icon?.textContent).toBe('close');
    });

    it('should clear error state when typing in the search box', () => {
      component.isNotFound = true;
      component.onInput();

      expect(component.isNotFound).toBeFalse();
    });

    it('should clear search and navigate home when "Go back" is clicked', () => {
      spyOn(component, 'onBackHome').and.callThrough();
      component.isNotFound = true;
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const backButton = Array.from(compiled.querySelectorAll('button')).find((btn) =>
        btn.textContent?.includes('Go back'),
      );

      backButton?.click();

      expect(component.onBackHome).toHaveBeenCalled();
      expect(component.isNotFound).toBeFalse();
      expect(component.searchControl.value).toBe('');
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/']);
    });

    it('should navigate to org route when searching from input', () => {
      component.searchControl.setValue('London');

      component.onSearch();

      expect(mockRouter.navigate).toHaveBeenCalledWith(['/org', '101-london-united-kingdom'], {
        queryParams: { display_year: 2025, disclosing_year: 2025 },
        state: { enrichedLocation: MOCK_SUGGESTIONS[0], selectedPin: null },
      });
    });

    it('should navigate to org route when selecting autocomplete suggestion', () => {
      component.onSearch('Los Angeles');

      expect(mockRouter.navigate).toHaveBeenCalledWith(['/org', '102-los-angeles-united-states'], {
        queryParams: { display_year: 'null' },
        state: { enrichedLocation: MOCK_SUGGESTIONS[1], selectedPin: null },
      });
    });

    it('opens the search overlay when openSearchOverlay is called', () => {
      expect(component.isOverlayOpen).toBeFalse();

      component.openSearchOverlay();

      expect(component.isOverlayOpen).toBeTrue();
    });

    it('closes the search overlay when closeSearchOverlay is called', () => {
      component.openSearchOverlay();
      expect(component.isOverlayOpen).toBeTrue();

      component.closeSearchOverlay();

      expect(component.isOverlayOpen).toBeFalse();
    });

    it('closes the search overlay when Escape is pressed', () => {
      component.openSearchOverlay();
      expect(component.isOverlayOpen).toBeTrue();

      component.onEscapeKey();

      expect(component.isOverlayOpen).toBeFalse();
    });

    it('toggles the map category filter from the legend', () => {
      component.setMapCategoryFilter('cities');

      expect(component.selectedMapCategoryFilter).toBe('cities');

      component.setMapCategoryFilter('cities');

      expect(component.selectedMapCategoryFilter).toBe('all');
      expect(mockAnalyticsService.capture).toHaveBeenCalledWith('map_category_filter_selected', {
        category: 'all',
        source: 'homepage_legend',
      });
    });

    it('splitMatch highlights the matched query within a name', () => {
      const parts = component.splitMatch('San Francisco, USA', 'San');

      expect(parts).toEqual([
        { text: '', bold: false },
        { text: 'San', bold: true },
        { text: ' Francisco, USA', bold: false },
      ]);
    });

    it('splitMatch returns the whole name when query is empty', () => {
      const parts = component.splitMatch('London', '');

      expect(parts).toEqual([{ text: 'London', bold: false }]);
    });

    it('splitMatch returns the whole name when query does not match', () => {
      const parts = component.splitMatch('London', 'xyz');

      expect(parts).toEqual([{ text: 'London', bold: false }]);
    });

    it('should navigate back to main route when back is clicked', () => {
      component.onBackHome();

      expect(mockRouter.navigate).toHaveBeenCalledWith(['/']);
    });
  });
});

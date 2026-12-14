import { Location } from '@angular/common';
import { Component, NO_ERRORS_SCHEMA, input, output, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { BehaviorSubject, EMPTY, Observable, Subject, of, throwError } from 'rxjs';
import { TranslateLoader, TranslateModule, TranslateService } from '@ngx-translate/core';
import { CityDetailPageComponent } from './city-detail';
import { LocationService } from '../../shared/services/location.service';
import { LocationCardComponent, type LocationCardTabKey } from '../location-card/location-card';
import { HazardMapService } from '../hazard-map/hazard-map.service';
import { GoogleMapsLoaderService } from '../../shared/services/google-maps-loader.service';
import { AskCdpAiService } from '../../core/ask-cdp-ai/ask-cdp-ai.service';
import { By } from '@angular/platform-browser';
import { LanguageService } from '../../shared/services/language.service';

class FakeLoader implements TranslateLoader {
  getTranslation(): Observable<any> {
    return of({
      askCdpAi: {
        buttonText: 'Ask CDP AI',
        emptyState: {
          title: 'Ask a question about {{location}}.',
          description: 'Description',
        },
      },
    });
  }
}

@Component({
  selector: 'app-location-card',
  standalone: true,
  template: '',
})
class StubLocationCardComponent {
  data = input<any>(null);
  disclosureSummary = input<any>(null);
  activeTab = input<LocationCardTabKey>('hazards');
  boundaryMapOpen = input<boolean>(false);
  backToMap = output<void>();
  activeTabChange = output<LocationCardTabKey>();
  actionHazardFilterChange = output<string | null>();
  boundaryMapOpenChange = output<boolean>();
}

describe('CityDetailPageComponent', () => {
  let component: CityDetailPageComponent;
  let fixture: ComponentFixture<CityDetailPageComponent>;
  let mockLocationService: jasmine.SpyObj<LocationService>;
  let mockRouter: jasmine.SpyObj<Router>;
  let mockBrowserLocation: jasmine.SpyObj<Location>;
  let mockHazardMapService: jasmine.SpyObj<HazardMapService>;
  let mockGoogleMapsLoaderService: jasmine.SpyObj<GoogleMapsLoaderService>;
  let askCdpAiServiceMock: any;
  let routeParamMap$: BehaviorSubject<any>;
  let routeQueryParamMap$: BehaviorSubject<any>;
  let routeData$: BehaviorSubject<any>;
  let matchMediaList: MediaQueryList;

  const MOCK_LOCATION_DATA = {
    organizationId: 867355,
    name: 'Junagadh',
    countryName: 'India',
    disclosureYear: 2026,
    lat: 21.5222,
    lng: 70.4579,
    hazards: { statistics: {}, hazards: [] },
    governmentActions: { goals: [], actions: [] },
    solutions: { solutions: {} },
  } as any;

  beforeEach(async () => {
    mockLocationService = jasmine.createSpyObj('LocationService', [
      'getLocationByOrganizationId',
      'getEnrichedLocationNames',
    ]);
    mockRouter = jasmine.createSpyObj('Router', [
      'navigate',
      'navigateByUrl',
      'createUrlTree',
      'serializeUrl',
      'isActive',
    ]);
    (mockRouter as any).events = of();
    (mockRouter as any).url = '/org/867355-junagadh-india/hazards';
    mockRouter.createUrlTree.and.returnValue({} as any);
    mockRouter.serializeUrl.and.returnValue('');
    mockRouter.isActive.and.returnValue(false);
    mockRouter.navigateByUrl.and.returnValue(Promise.resolve(true));
    mockBrowserLocation = jasmine.createSpyObj<Location>('Location', ['replaceState', 'getState']);
    mockBrowserLocation.getState.and.returnValue({});
    mockHazardMapService = jasmine.createSpyObj('HazardMapService', ['getHazardLayer']);
    mockGoogleMapsLoaderService = jasmine.createSpyObj('GoogleMapsLoaderService', ['loadApi']);
    routeParamMap$ = new BehaviorSubject(
      convertToParamMap({ organizationSlug: '867355-junagadh-india' }),
    );
    routeQueryParamMap$ = new BehaviorSubject(convertToParamMap({}));
    matchMediaList = {
      matches: true,
      media: '(max-width: 1023px)',
      onchange: null,
      addEventListener: jasmine.createSpy('addEventListener'),
      removeEventListener: jasmine.createSpy('removeEventListener'),
      addListener: jasmine.createSpy('addListener'),
      removeListener: jasmine.createSpy('removeListener'),
      dispatchEvent: jasmine.createSpy('dispatchEvent'),
    } as unknown as MediaQueryList;
    spyOn(window, 'matchMedia').and.returnValue(matchMediaList);
    askCdpAiServiceMock = {
      conversationHistory: signal<any[]>([]),
      disclosure: signal<string | null>(null),
      isDisclosureLoading: signal<boolean>(false),
      disclosureError: signal<string | null>(null),
      followUpQuestions: signal<string[]>([]),
      isFollowUpLoading: signal<boolean>(false),
      followUpError: signal<string | null>(null),
      setLocationContext: jasmine.createSpy('setLocationContext'),
      setReferenceOrganizations: jasmine.createSpy('setReferenceOrganizations'),
      clearSession: jasmine.createSpy('clearSession'),
      loadStarterQuestions: jasmine.createSpy('loadStarterQuestions').and.returnValue(of(void 0)),
      getFollowUpQuestions: jasmine.createSpy('getFollowUpQuestions').and.returnValue(of(void 0)),
      sendChatQuery: jasmine.createSpy('sendChatQuery').and.returnValue(of(void 0)),
    };

    mockLocationService.getEnrichedLocationNames.and.returnValue(of([]));
    mockHazardMapService.getHazardLayer.and.returnValue(of(null));
    mockGoogleMapsLoaderService.loadApi.and.returnValue(EMPTY);
    routeData$ = new BehaviorSubject({});

    await TestBed.configureTestingModule({
      imports: [
        CityDetailPageComponent,
        TranslateModule.forRoot({
          loader: { provide: TranslateLoader, useClass: FakeLoader },
        }),
      ],
      providers: [
        { provide: LocationService, useValue: mockLocationService },
        { provide: Router, useValue: mockRouter },
        { provide: Location, useValue: mockBrowserLocation },
        { provide: HazardMapService, useValue: mockHazardMapService },
        { provide: GoogleMapsLoaderService, useValue: mockGoogleMapsLoaderService },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: routeParamMap$.asObservable(),
            queryParamMap: routeQueryParamMap$.asObservable(),
            data: routeData$.asObservable(),
          },
        },
        { provide: AskCdpAiService, useValue: askCdpAiServiceMock },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    })
      .overrideComponent(CityDetailPageComponent, {
        remove: { imports: [LocationCardComponent] },
        add: { imports: [StubLocationCardComponent] },
      })
      .compileComponents();

    TestBed.inject(TranslateService).use('en');

    mockLocationService.getLocationByOrganizationId.and.returnValue(of(MOCK_LOCATION_DATA));

    fixture = TestBed.createComponent(CityDetailPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    document.documentElement.classList.remove('overflow-hidden');
    document.body.classList.remove('overflow-hidden');
  });

  it('loads location details by organization ID', () => {
    expect(mockLocationService.getLocationByOrganizationId).toHaveBeenCalledWith(
      '867355',
      undefined,
    );
    expect(component.locationData).toEqual(MOCK_LOCATION_DATA);
    expect(component.isLoading).toBeFalse();
    expect(component.isNotFound).toBeFalse();
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/org', '867355-junagadh-india', 'hazards'], {
      replaceUrl: true,
      queryParams: { disclosing_year: 2026 },
      queryParamsHandling: 'merge',
    });
  });

  it('loads the latest profile for a GEE-only route and keeps its enriched data', () => {
    const enrichedLocation = {
      organizationId: 867355,
      slug: '867355-junagadh-india',
      name: 'Junagadh',
      country: 'India',
      disclosesToCDP: false,
      isReportingLeader: false,
      year: 2026,
      disclosureStatus: 'Non-Disclosed',
      publicStatus: 'GEE-Derived',
      displayYear: null,
      messageStatus: 'Warning',
      hasEverDisclosed: false,
      latestDisclosingYear: 2026,
    };
    const selectedPin = {
      organizationId: 867355,
      disclosingYear: 2026,
      name: 'Junagadh',
      lat: 21.5222,
      lng: 70.4579,
    };
    mockBrowserLocation.getState.and.returnValue({ enrichedLocation, selectedPin });
    mockLocationService.getLocationByOrganizationId.calls.reset();
    routeQueryParamMap$.next(convertToParamMap({ display_year: 'null' }));
    fixture.detectChanges();

    expect(mockLocationService.getLocationByOrganizationId).toHaveBeenCalledOnceWith(
      '867355',
      undefined,
    );
    expect(component.locationData).toEqual(MOCK_LOCATION_DATA);
    expect(component.isGeeOnly).toBeTrue();
    expect(component.displayYear).toBeNull();
    expect(component.enrichedLocation).toEqual(jasmine.objectContaining(enrichedLocation));
    expect(component.selectedPin).toEqual(jasmine.objectContaining(selectedPin));
    expect(component.isLoading).toBeFalse();
    expect(component.isNotFound).toBeFalse();
  });

  it('loads the profile for a non-null display year and retains the enriched item', () => {
    const enrichedLocation = {
      organizationId: 867355,
      slug: '867355-junagadh-india',
      name: 'Junagadh',
      country: 'India',
      disclosesToCDP: true,
      isReportingLeader: false,
      year: 2026,
      disclosureStatus: 'Submitted',
      publicStatus: 'Public',
      displayYear: 2025,
      messageStatus: 'None',
      hasEverDisclosed: true,
      latestDisclosingYear: 2026,
    };
    mockBrowserLocation.getState.and.returnValue({ enrichedLocation, selectedPin: null });
    mockLocationService.getLocationByOrganizationId.calls.reset();
    routeQueryParamMap$.next(convertToParamMap({ display_year: '2025', disclosing_year: '2025' }));
    fixture.detectChanges();

    expect(mockLocationService.getLocationByOrganizationId).toHaveBeenCalledOnceWith(
      '867355',
      2025,
    );
    expect(component.enrichedLocation).toEqual(jasmine.objectContaining(enrichedLocation));
    expect(component.isGeeOnly).toBeFalse();
  });

  it('does not add a year to a GEE-only route or reload it when the tab changes', () => {
    mockRouter.navigate.calls.reset();
    mockLocationService.getLocationByOrganizationId.calls.reset();
    routeQueryParamMap$.next(convertToParamMap({ display_year: 'null' }));
    routeParamMap$.next(
      convertToParamMap({ organizationSlug: '867355-junagadh-india', tab: 'solutions' }),
    );
    fixture.detectChanges();

    expect(mockLocationService.getLocationByOrganizationId).toHaveBeenCalledTimes(1);
    expect(mockRouter.navigate).not.toHaveBeenCalled();
  });

  it('fetches the enriched record on a direct link and keeps it when the tab changes', () => {
    const enrichedLocation = { organizationId: 999, displayYear: 2025, messageStatus: 'Warning' };
    mockLocationService.getEnrichedLocationNames.and.returnValue(of([enrichedLocation as any]));
    mockLocationService.getEnrichedLocationNames.calls.reset();

    routeParamMap$.next(convertToParamMap({ organizationSlug: '999-elsewhere' }));
    routeParamMap$.next(convertToParamMap({ organizationSlug: '999-elsewhere', tab: 'actions' }));
    fixture.detectChanges();

    expect(mockLocationService.getEnrichedLocationNames).toHaveBeenCalledTimes(1);
    expect(component.enrichedLocation).toEqual(enrichedLocation as any);
    const card = fixture.debugElement.query(By.directive(StubLocationCardComponent));
    expect(card.componentInstance.disclosureSummary()).toEqual(enrichedLocation);
  });

  it('still shows the profile when the enriched record cannot be fetched', () => {
    spyOn(console, 'error');
    mockLocationService.getEnrichedLocationNames.and.returnValue(
      throwError(() => new Error('bad data')),
    );
    routeParamMap$.next(convertToParamMap({ organizationSlug: '999-elsewhere' }));
    fixture.detectChanges();

    expect(component.locationData).toEqual(MOCK_LOCATION_DATA);
    expect(component.enrichedLocation).toBeNull();
  });

  it('resolves malformed year query parameters to the latest profile year', () => {
    mockLocationService.getLocationByOrganizationId.calls.reset();
    mockRouter.navigate.calls.reset();
    routeQueryParamMap$.next(convertToParamMap({ disclosing_year: 'not-a-year' }));
    fixture.detectChanges();

    expect(mockLocationService.getLocationByOrganizationId).toHaveBeenCalledOnceWith(
      '867355',
      undefined,
    );
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/org', '867355-junagadh-india', 'hazards'], {
      replaceUrl: true,
      queryParams: { disclosing_year: 2026 },
      queryParamsHandling: 'merge',
    });
  });

  it('uses the resolved year when reloading after a language change', () => {
    mockLocationService.getLocationByOrganizationId.calls.reset();

    TestBed.inject(LanguageService).switchLanguage('es');
    fixture.detectChanges();

    expect(mockLocationService.getLocationByOrganizationId).toHaveBeenCalledOnceWith(
      '867355',
      2026,
    );
  });

  it('sets not found when a yearless profile has no valid disclosure year', () => {
    const consoleError = spyOn(console, 'error');
    mockLocationService.getLocationByOrganizationId.and.returnValue(
      of({ ...MOCK_LOCATION_DATA, disclosureYear: null }),
    );
    routeQueryParamMap$.next(convertToParamMap({ disclosing_year: 'invalid' }));
    fixture.detectChanges();

    expect(component.isLoading).toBeFalse();
    expect(component.isNotFound).toBeTrue();
    expect(component.locationData).toBeNull();
    expect(consoleError).toHaveBeenCalled();
  });

  it('passes the active tab as the AI context area', () => {
    expect(askCdpAiServiceMock.setLocationContext).toHaveBeenCalledWith(
      MOCK_LOCATION_DATA,
      'hazards',
      null,
    );

    routeParamMap$.next(
      convertToParamMap({ organizationSlug: '867355-junagadh-india', tab: 'solutions' }),
    );
    fixture.detectChanges();

    expect(askCdpAiServiceMock.setLocationContext).toHaveBeenCalledWith(
      MOCK_LOCATION_DATA,
      'solutions',
      null,
    );
  });

  it('prefetches starter questions for the selected tab after loading the location', () => {
    expect(askCdpAiServiceMock.setLocationContext).toHaveBeenCalledWith(
      MOCK_LOCATION_DATA,
      'hazards',
      null,
    );
    expect(askCdpAiServiceMock.loadStarterQuestions).toHaveBeenCalled();
  });

  it('passes the selected actions hazard filter into the AI context', () => {
    routeParamMap$.next(
      convertToParamMap({ organizationSlug: '867355-junagadh-india', tab: 'actions' }),
    );
    fixture.detectChanges();
    askCdpAiServiceMock.setLocationContext.calls.reset();

    component.onActionHazardFilterChange('EXTREME_HEAT|');

    expect(component.selectedActionHazardFilter).toBe('EXTREME_HEAT|');
    expect(askCdpAiServiceMock.setLocationContext).toHaveBeenCalledWith(
      MOCK_LOCATION_DATA,
      'actions',
      'EXTREME_HEAT|',
    );
  });

  it('sets not found when API fails', () => {
    mockLocationService.getLocationByOrganizationId.and.returnValue(
      throwError(() => new Error('404')),
    );

    routeParamMap$.next(convertToParamMap({ organizationSlug: '999999' }));
    fixture.detectChanges();

    expect(component.isLoading).toBeFalse();
    expect(component.isNotFound).toBeTrue();
    expect(component.locationData).toBeNull();
  });

  it('ignores stale location responses after the language changes', () => {
    const languageService = TestBed.inject(LanguageService);
    const spanishLocation = {
      ...MOCK_LOCATION_DATA,
      reportingLanguage: 'es',
      hazards: { statistics: {}, hazards: [{ description: 'es drought' }] },
    } as any;
    const japaneseLocation = {
      ...MOCK_LOCATION_DATA,
      reportingLanguage: 'ja',
      hazards: { statistics: {}, hazards: [{ description: 'ja drought' }] },
    } as any;
    const spanishResponse$ = new Subject<any>();
    const japaneseResponse$ = new Subject<any>();

    mockLocationService.getLocationByOrganizationId.calls.reset();
    mockLocationService.getLocationByOrganizationId.and.returnValues(
      spanishResponse$,
      japaneseResponse$,
    );

    languageService.switchLanguage('es');
    fixture.detectChanges();
    languageService.switchLanguage('ja');
    fixture.detectChanges();

    spanishResponse$.next(spanishLocation);
    spanishResponse$.complete();
    fixture.detectChanges();

    expect(component.locationData).toBeNull();
    expect(component.isLoading).toBeTrue();

    japaneseResponse$.next(japaneseLocation);
    japaneseResponse$.complete();
    fixture.detectChanges();

    expect(component.locationData).toBe(japaneseLocation);
    expect(component.isLoading).toBeFalse();
  });

  it('navigates when tabs change', () => {
    component.onTabChange('actions');

    expect(mockRouter.navigate).toHaveBeenCalledWith(['/org', '867355-junagadh-india', 'actions'], {
      queryParamsHandling: 'preserve',
    });
  });

  it('uses the disclosure year from the route and preserves it when changing tabs', () => {
    mockLocationService.getLocationByOrganizationId.calls.reset();
    routeQueryParamMap$.next(convertToParamMap({ disclosing_year: '2024' }));
    fixture.detectChanges();

    expect(mockLocationService.getLocationByOrganizationId).toHaveBeenCalledOnceWith(
      '867355',
      2024,
    );

    TestBed.inject(LanguageService).switchLanguage('es');
    fixture.detectChanges();
    expect(mockLocationService.getLocationByOrganizationId.calls.mostRecent().args).toEqual([
      '867355',
      2024,
    ]);

    mockRouter.navigate.calls.reset();
    component.onTabChange('actions');
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/org', '867355-junagadh-india', 'actions'], {
      queryParamsHandling: 'preserve',
    });
  });

  it('canonicalizes legacy numeric org routes after loading location details', () => {
    mockRouter.navigate.calls.reset();
    mockLocationService.getLocationByOrganizationId.calls.reset();
    routeQueryParamMap$.next(convertToParamMap({ disclosing_year: '2024' }));

    routeParamMap$.next(convertToParamMap({ organizationSlug: '867355', tab: 'hazards' }));
    fixture.detectChanges();

    expect(mockLocationService.getLocationByOrganizationId).toHaveBeenCalledOnceWith(
      '867355',
      2024,
    );
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/org', '867355-junagadh-india', 'hazards'], {
      replaceUrl: true,
      queryParams: { disclosing_year: 2024 },
      queryParamsHandling: 'merge',
    });
  });

  it('preserves the chatopen query parameter when tabs change while the AI sidebar is open', () => {
    component.isAiOpen = true;

    component.onTabChange('actions');

    expect(mockRouter.navigateByUrl).toHaveBeenCalledWith(
      '/org/867355-junagadh-india/actions?chatopen',
    );
  });

  it('should open the AI sidebar without fetching starter questions again', () => {
    component.isAiOpen = false;
    fixture.detectChanges();
    const starterQuestionFetchCount = askCdpAiServiceMock.loadStarterQuestions.calls.count();
    const button = fixture.debugElement.query(By.css('[data-testid="ask-ai-toggle"]'));
    expect(button).toBeTruthy();

    button.nativeElement.click();
    fixture.detectChanges();

    expect(component.isAiOpen).toBeTrue();
    expect(mockRouter.navigateByUrl).toHaveBeenCalledWith(
      '/org/867355-junagadh-india/hazards?chatopen',
    );
    expect(askCdpAiServiceMock.loadStarterQuestions.calls.count()).toBe(starterQuestionFetchCount);
  });

  it('opens and closes the AI sidebar from the chatopen query parameter', () => {
    component.isAiOpen = false;

    routeQueryParamMap$.next(convertToParamMap({ chatopen: 'true' }));
    fixture.detectChanges();

    expect(component.isAiOpen).toBeTrue();

    routeQueryParamMap$.next(convertToParamMap({}));
    fixture.detectChanges();

    expect(component.isAiOpen).toBeFalse();
  });

  it('locks mobile page scroll and renders a backdrop while the AI sidebar is open', () => {
    routeQueryParamMap$.next(convertToParamMap({ chatopen: 'true' }));
    fixture.detectChanges();

    expect(component.isAiOpen).toBeTrue();
    expect(document.documentElement.classList.contains('overflow-hidden')).toBeTrue();
    expect(document.body.classList.contains('overflow-hidden')).toBeTrue();
    expect(fixture.nativeElement.querySelector('.bg-black\\/40')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('#ask-ai-panel')?.getAttribute('role')).toBe(
      'dialog',
    );
  });

  it('closes the mobile AI sidebar when the backdrop is clicked', () => {
    routeQueryParamMap$.next(convertToParamMap({ chatopen: 'true' }));
    fixture.detectChanges();

    const backdrop: HTMLButtonElement | null =
      fixture.nativeElement.querySelector('button.bg-black\\/40');
    expect(backdrop).not.toBeNull();

    backdrop?.click();
    fixture.detectChanges();

    expect(component.isAiOpen).toBeFalse();
    expect(document.documentElement.classList.contains('overflow-hidden')).toBeFalse();
    expect(document.body.classList.contains('overflow-hidden')).toBeFalse();
    expect(mockRouter.navigate).toHaveBeenCalledWith(
      [],
      jasmine.objectContaining({
        queryParams: { chatopen: null },
        queryParamsHandling: 'merge',
      }),
    );
  });

  it('removes the chatopen query parameter when the AI sidebar closes', () => {
    component.isAiOpen = true;
    mockRouter.navigate.calls.reset();

    component.onAiOpenChange(false);

    expect(component.isAiOpen).toBeFalse();
    expect(mockRouter.navigate).toHaveBeenCalledWith(
      [],
      jasmine.objectContaining({
        queryParams: { chatopen: null },
        queryParamsHandling: 'merge',
      }),
    );
  });

  it('opens the AI sidebar automatically when route data requests it', () => {
    component.isAiOpen = false;
    askCdpAiServiceMock.loadStarterQuestions.calls.reset();

    routeData$.next({ openAiPanel: true });
    fixture.detectChanges();

    expect(component.isAiOpen).toBeTrue();
    expect(askCdpAiServiceMock.loadStarterQuestions).toHaveBeenCalled();
  });

  it('should simulate clicking on one of the suggestion follow ups', () => {
    // Setup state: AI panel is open, suggestions are available
    component.isAiOpen = true;
    askCdpAiServiceMock.conversationHistory.set([
      { role: 'user', content: 'Previous question' },
      { role: 'assistant', content: 'Previous answer' },
    ]);
    askCdpAiServiceMock.followUpQuestions.set(['Follow Up 1', 'Follow Up 2']);
    fixture.detectChanges();

    const toggle = fixture.debugElement.query(By.css('[data-testid="ask-ai-suggestions-toggle"]'));
    expect(toggle).toBeTruthy();
    toggle.nativeElement.click();
    fixture.detectChanges();

    const suggestions = fixture.debugElement.queryAll(By.css('[data-testid="ask-ai-suggestion"]'));
    expect(suggestions.length).toBeGreaterThan(0);

    const firstSuggestion = suggestions[0];
    firstSuggestion.nativeElement.click();
    fixture.detectChanges();

    const clickedQuestion = askCdpAiServiceMock.followUpQuestions()[0];
    expect(askCdpAiServiceMock.sendChatQuery).toHaveBeenCalledWith(clickedQuestion);
  });

  it('should simulate sending a custom response', () => {
    component.isAiOpen = true;
    fixture.detectChanges();

    const input = fixture.debugElement.query(By.css('[data-testid="ask-ai-input"]'));
    expect(input).toBeTruthy();

    const customQuery = 'My custom question';
    const askCdpAiComponent = fixture.debugElement.query(
      By.css('app-ask-cdp-ai'),
    ).componentInstance;
    askCdpAiComponent.userQuery = customQuery;
    fixture.detectChanges();

    const sendButton = fixture.debugElement.query(By.css('[data-testid="ask-ai-send-button"]'));
    expect(sendButton.nativeElement.disabled).toBeFalse();

    sendButton.nativeElement.click();
    fixture.detectChanges();

    expect(askCdpAiServiceMock.sendChatQuery).toHaveBeenCalledWith(customQuery);
  });
});

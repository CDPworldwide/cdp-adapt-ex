import { CommonModule } from '@angular/common';
import { DOCUMENT, Location } from '@angular/common';
import { Component, DestroyRef, OnInit, effect, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { combineLatest } from 'rxjs';
import { AskCdpAiComponent } from '../ask-cdp-ai/ask-cdp-ai.component';
import {
  LocationCardComponent,
  type LocationCardTabKey,
  type LocationData,
} from '../location-card/location-card';
import { LocationService } from '../../shared/services/location.service';
import { TranslateModule } from '@ngx-translate/core';
import { AppHeaderComponent } from '../../shared/app-header/app-header';
import { AskCdpAiLogoIconComponent } from '../../shared/icons/ask-cdp-ai-logo-icon.component';
import { AskCdpAiService } from '../../core/ask-cdp-ai/ask-cdp-ai.service';
import { LanguageService } from '../../shared/services/language.service';
import { FeedbackService } from '../../shared/services/feedback.service';
import { MobileKeyboardViewportService } from '../../shared/services/mobile-keyboard-viewport.service';
import {
  buildOrganizationSlugSegment,
  extractOrganizationIdFromRouteSegment,
} from '../../shared/utils/org-slug.util';
import type {
  EnrichedLocationSuggestion,
  LocationDetailNavigationState,
} from '../../shared/services/location-suggestion';
import type { LocationPin } from '@pac-api/client';

const DEFAULT_TAB: LocationCardTabKey = 'hazards';
const VALID_TABS: readonly LocationCardTabKey[] = ['hazards', 'actions', 'solutions'];

function getValidDisclosingYear(value: unknown): number | null {
  const year = Number(value);
  return Number.isSafeInteger(year) && year > 0 ? year : null;
}

@Component({
  selector: 'app-city-detail',
  imports: [
    CommonModule,
    TranslateModule,
    AppHeaderComponent,
    AskCdpAiComponent,
    LocationCardComponent,
    AskCdpAiLogoIconComponent,
  ],
  templateUrl: './city-detail.html',
  styleUrl: './city-detail.css',
  host: { class: 'flex flex-col flex-1 min-h-0' },
})
export class CityDetailPageComponent implements OnInit {
  locationData: LocationData | null = null;
  isLoading = true;
  isNotFound = false;
  organizationId: string | null = null;
  displayYear: number | null = null;
  isGeeOnly = false;
  enrichedLocation: EnrichedLocationSuggestion | null = null;
  selectedPin: LocationPin | null = null;
  private organizationRouteSegment: string | null = null;
  activeTab: LocationCardTabKey = DEFAULT_TAB;
  isAiOpen = false;
  isBoundaryMapOpen = false;
  selectedActionHazardFilter: string | null = null;
  private loadedDisclosingYear: number | null = null;
  private routeDisclosingYear: number | null = null;
  private loadedOrganizationId: string | null = null;
  private loadedLanguage: string | null = null;
  private locationLoadRequestId = 0;
  private isChatRoute = false;

  private destroyRef = inject(DestroyRef);
  private languageService = inject(LanguageService);
  private feedbackService = inject(FeedbackService);
  private mobileKeyboardViewportService = inject(MobileKeyboardViewportService);
  private document = inject(DOCUMENT);
  private mobileChatMediaQuery =
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 1023px)') : null;
  private readonly onMobileChatViewportChange = () => this.updatePageScrollLock();

  constructor(
    private locationService: LocationService,
    private askCdpAiService: AskCdpAiService,
    private route: ActivatedRoute,
    private router: Router,
    private browserLocation: Location,
  ) {
    effect(() => {
      const lang = this.languageService.currentLang();
      if (!this.loadedOrganizationId || this.loadedLanguage === lang || this.isGeeOnly) {
        return;
      }

      this.loadLocationByOrganizationId(this.loadedOrganizationId, this.loadedDisclosingYear);
    });
  }

  ngOnInit(): void {
    this.mobileKeyboardViewportService.startTracking(this.destroyRef);
    this.mobileChatMediaQuery?.addEventListener('change', this.onMobileChatViewportChange);
    this.destroyRef.onDestroy(() => {
      this.mobileChatMediaQuery?.removeEventListener('change', this.onMobileChatViewportChange);
      this.setDocumentScrollLocked(false);
    });

    combineLatest([this.route.paramMap, this.route.queryParamMap, this.route.data])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(([params, queryParams, data]) => {
        const hasDisplayYear = queryParams.has('display_year');
        const displayYearParam = queryParams.get('display_year');
        const isGeeOnly = hasDisplayYear && displayYearParam === 'null';
        const selectedYear = hasDisplayYear
          ? isGeeOnly
            ? null
            : getValidDisclosingYear(displayYearParam)
          : getValidDisclosingYear(queryParams.get('disclosing_year'));
        this.displayYear = selectedYear;
        this.isGeeOnly = isGeeOnly;
        this.routeDisclosingYear = selectedYear;
        const organizationSegment = params.get('organizationSlug') ?? params.get('organizationId');
        const organizationId = extractOrganizationIdFromRouteSegment(organizationSegment);
        this.organizationRouteSegment = organizationSegment;
        this.organizationId = organizationId;
        this.activeTab = this.normalizeTab(params.get('tab'));
        this.isChatRoute = data['openAiPanel'] === true;
        this.isAiOpen = this.isChatRoute || queryParams.has('chatopen');
        const mapOpenParam = queryParams.get('mapopen');
        this.isBoundaryMapOpen =
          queryParams.has('mapopen') && mapOpenParam !== 'false' && mapOpenParam !== '0';
        this.updatePageScrollLock();

        if (!organizationId) {
          this.isLoading = false;
          this.isNotFound = true;
          return;
        }

        this.setNavigationContext(Number(organizationId), selectedYear);

        if (hasDisplayYear && !isGeeOnly && selectedYear === null) {
          console.error(`Invalid display year in location route: ${displayYearParam}`);
          this.isLoading = false;
          this.isNotFound = true;
          this.locationData = null;
          return;
        }

        if (isGeeOnly) {
          this.loadedOrganizationId = organizationId;
          this.loadedDisclosingYear = null;
          this.loadedLanguage = this.languageService.currentLang();
          this.locationData = null;
          this.isNotFound = false;
          this.isLoading = false;
          this.updateFeedbackContext();
          if (!this.enrichedLocation) {
            this.loadEnrichedLocationForOrganization(organizationId);
          }
          return;
        }

        if (
          this.loadedOrganizationId !== organizationId ||
          this.loadedDisclosingYear !== selectedYear
        ) {
          this.loadedOrganizationId = organizationId;
          this.loadLocationByOrganizationId(organizationId, selectedYear);
          return;
        }

        if (this.locationData) {
          this.ensureCanonicalOrganizationRoute(this.locationData, this.loadedDisclosingYear);
        }
        this.prefetchStarterQuestions();
      });
  }

  onBackHome(): void {
    this.router.navigate(['/']);
  }

  onTabChange(tab: LocationCardTabKey): void {
    if (!this.organizationId || tab === this.activeTab) {
      return;
    }

    const organizationRouteSegment = this.currentOrganizationRouteSegment();
    if (this.isAiOpen) {
      this.navigateToChatOpenUrl(this.buildChatOpenUrl(`/org/${organizationRouteSegment}/${tab}`));
      return;
    }

    this.router.navigate(['/org', organizationRouteSegment, tab], {
      queryParamsHandling: 'preserve',
    });
  }

  openAiPanel(): void {
    this.isAiOpen = true;
    this.updatePageScrollLock();
    this.navigateToChatOpenUrl(this.buildChatOpenUrl());
  }

  onAiOpenChange(isOpen: boolean): void {
    this.isAiOpen = isOpen;
    this.updatePageScrollLock();

    if (!isOpen) {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { chatopen: null },
        queryParamsHandling: 'merge',
      });
    }
  }

  onBoundaryMapOpenChange(isOpen: boolean): void {
    this.isBoundaryMapOpen = isOpen;

    if (isOpen) {
      this.navigateToFlagUrl(this.buildQueryFlagUrl('mapopen'));
      return;
    }

    if (this.route.snapshot.queryParamMap.has('mapopen')) {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { mapopen: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
    }
  }

  private buildChatOpenUrl(path = this.router.url.split('?')[0].split('#')[0]): string {
    return this.buildQueryFlagUrl('chatopen', path);
  }

  private buildQueryFlagUrl(
    flagName: string,
    path = this.router.url.split('?')[0].split('#')[0],
  ): string {
    const [_currentPath, fragment = ''] = this.router.url.split('#');
    const queryString = this.router.url.split('#')[0].split('?')[1] || '';
    const queryParams = queryString
      .split('&')
      .filter(Boolean)
      .filter((param) => decodeURIComponent(param.split('=')[0]) !== flagName);

    queryParams.push(flagName);

    return `${path}?${queryParams.join('&')}${fragment ? `#${fragment}` : ''}`;
  }

  private navigateToChatOpenUrl(url: string): void {
    this.navigateToFlagUrl(url);
  }

  private navigateToFlagUrl(url: string): void {
    void this.router.navigateByUrl(url).then((navigated) => {
      if (navigated) {
        this.browserLocation.replaceState(url);
      }
    });
  }

  private loadLocationByOrganizationId(
    organizationId: string,
    disclosingYear: number | null,
  ): void {
    const requestedLanguage = this.languageService.currentLang();
    const requestId = ++this.locationLoadRequestId;

    this.isLoading = true;
    this.isNotFound = false;
    this.locationData = null;
    this.loadedLanguage = requestedLanguage;
    this.loadedDisclosingYear = disclosingYear;

    this.locationService
      .getLocationByOrganizationId(organizationId, disclosingYear ?? undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          if (
            !this.isCurrentLocationRequest(
              organizationId,
              requestedLanguage,
              disclosingYear,
              requestId,
            )
          ) {
            return;
          }

          const resolvedYear = disclosingYear ?? getValidDisclosingYear(data.disclosureYear);
          if (resolvedYear === null) {
            console.error(
              `Location profile for organization ${organizationId} did not include a valid disclosure year.`,
            );
            this.isLoading = false;
            this.isNotFound = true;
            return;
          }

          this.loadedDisclosingYear = resolvedYear;
          this.locationData = data;
          this.ensureCanonicalOrganizationRoute(data, resolvedYear);
          this.updateFeedbackContext();
          this.isLoading = false;
          this.prefetchStarterQuestions();
        },
        error: () => {
          if (
            !this.isCurrentLocationRequest(
              organizationId,
              requestedLanguage,
              disclosingYear,
              requestId,
            )
          ) {
            return;
          }

          this.isLoading = false;
          this.isNotFound = true;
        },
      });
  }

  private setNavigationContext(organizationId: number, displayYear: number | null): void {
    const state = this.browserLocation.getState();
    if (!state || typeof state !== 'object') {
      this.enrichedLocation = null;
      this.selectedPin = null;
      return;
    }

    const navigationState = state as Partial<LocationDetailNavigationState>;
    const enrichedLocation = navigationState.enrichedLocation;
    this.enrichedLocation =
      enrichedLocation?.organizationId === organizationId &&
      enrichedLocation.displayYear === displayYear
        ? enrichedLocation
        : null;

    const selectedPin = navigationState.selectedPin;
    this.selectedPin = selectedPin?.organizationId === organizationId ? selectedPin : null;
  }

  private loadEnrichedLocationForOrganization(organizationId: string): void {
    const requestedLanguage = this.languageService.currentLang();
    const requestId = ++this.locationLoadRequestId;
    this.isLoading = true;
    this.loadedOrganizationId = organizationId;
    this.loadedDisclosingYear = null;
    this.loadedLanguage = requestedLanguage;

    this.locationService
      .getEnrichedLocationNames()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (locations) => {
          if (!this.isCurrentLocationRequest(organizationId, requestedLanguage, null, requestId)) {
            return;
          }

          const enrichedLocation = locations.find(
            (location) => location.organizationId === Number(organizationId),
          );
          if (!enrichedLocation || enrichedLocation.displayYear !== null) {
            console.error(
              `No GEE-only enrichment record found for organization ${organizationId}.`,
            );
            this.isLoading = false;
            this.isNotFound = true;
            return;
          }

          this.enrichedLocation = enrichedLocation;
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error fetching enriched location details:', error);
          this.isLoading = false;
          this.isNotFound = true;
        },
      });
  }

  private isCurrentLocationRequest(
    organizationId: string,
    language: string,
    disclosingYear: number | null,
    requestId: number,
  ): boolean {
    return (
      requestId === this.locationLoadRequestId &&
      organizationId === this.loadedOrganizationId &&
      language === this.loadedLanguage &&
      disclosingYear === this.loadedDisclosingYear
    );
  }

  private prefetchStarterQuestions(): void {
    if (!this.locationData) {
      return;
    }

    this.updateFeedbackContext();
    this.updateAiLocationContext();
    this.askCdpAiService
      .loadStarterQuestions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  onActionHazardFilterChange(filter: string | null): void {
    this.selectedActionHazardFilter = filter;
    this.updateAiLocationContext();
  }

  private updateAiLocationContext(): void {
    if (!this.locationData) {
      return;
    }

    this.askCdpAiService.setLocationContext(
      this.locationData,
      this.activeTab,
      this.activeTab === 'actions' ? this.selectedActionHazardFilter : null,
    );
  }

  private currentOrganizationRouteSegment(): string {
    if (this.locationData && this.organizationId) {
      return buildOrganizationSlugSegment(
        this.organizationId,
        this.locationData.name,
        this.locationData.countryName,
      );
    }

    return this.organizationRouteSegment ?? this.organizationId ?? '';
  }

  private ensureCanonicalOrganizationRoute(
    locationData: LocationData,
    disclosingYear: number | null,
  ): void {
    if (!this.organizationId) {
      return;
    }

    if (disclosingYear === null) {
      return;
    }

    const canonicalSegment = buildOrganizationSlugSegment(
      this.organizationId,
      locationData.name,
      locationData.countryName,
    );

    if (
      this.organizationRouteSegment === canonicalSegment &&
      this.routeDisclosingYear === disclosingYear
    ) {
      return;
    }

    this.organizationRouteSegment = canonicalSegment;
    const routeSuffix = this.isChatRoute ? 'chat' : this.activeTab;
    this.router.navigate(['/org', canonicalSegment, routeSuffix], {
      replaceUrl: true,
      queryParams: { disclosing_year: disclosingYear },
      queryParamsHandling: 'merge',
    });
  }

  private normalizeTab(tab: string | null): LocationCardTabKey {
    if (tab && VALID_TABS.includes(tab as LocationCardTabKey)) {
      return tab as LocationCardTabKey;
    }

    return DEFAULT_TAB;
  }

  private updateFeedbackContext(): void {
    this.feedbackService.setLocationContext({
      locationId: this.organizationId,
      locationName: this.locationData?.name,
      activeTab: this.activeTab,
    });
  }

  private updatePageScrollLock(): void {
    this.setDocumentScrollLocked(Boolean(this.isAiOpen && this.mobileChatMediaQuery?.matches));
  }

  private setDocumentScrollLocked(isLocked: boolean): void {
    this.document.documentElement.classList.toggle('overflow-hidden', isLocked);
    this.document.body.classList.toggle('overflow-hidden', isLocked);
  }
}

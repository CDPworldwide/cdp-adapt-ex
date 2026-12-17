import { TestBed } from '@angular/core/testing';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import en from '../../../../assets/i18n/en.json';
import { EdgeCaseBannerComponent } from './edge-case-banner.component';
import type { EdgeCaseBanner, EdgeCaseBannerVariant } from './edge-case-banner.util';

describe('EdgeCaseBannerComponent', () => {
  const params = { year: 2026, previousYear: 2025, displayYear: 2025 };

  function render(variant: EdgeCaseBannerVariant): HTMLElement {
    const fixture = TestBed.createComponent(EdgeCaseBannerComponent);
    fixture.componentRef.setInput('banner', { variant, params } satisfies EdgeCaseBanner);
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('[data-testid="edge-case-banner"]');
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [EdgeCaseBannerComponent, TranslateModule.forRoot()],
    });
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', en);
    translate.use('en');
  });

  const cases: [EdgeCaseBannerVariant, string, string][] = [
    ['no-hazards', 'bg-cdp-purple', 'No hazards disclosed'],
    ['non-public', 'bg-cdp-neutral-01', '2026 report not available for public view'],
    ['latest-non-public', 'bg-cdp-neutral-01', 'comes from its 2025 disclosure'],
    ['latest-not-disclosed', 'bg-cdp-purple', '2026 report not available'],
    ['not-disclosed', 'bg-cdp-purple', '2026 report not available'],
    ['never-disclosed', 'bg-cdp-purple', '2026 report not available'],
  ];
  for (const [variant, background, text] of cases) {
    it(`renders the ${variant} banner`, () => {
      const banner = render(variant);
      expect(banner.classList).toContain(background);
      expect(banner.textContent).toContain(text);
      expect(banner.textContent).not.toContain('{{');
    });
  }

  // Banners for orgs that didn't respond share one title; the description says what is shown.
  const descriptions: [EdgeCaseBannerVariant, string][] = [
    ['latest-not-disclosed', 'comes from its 2025 disclosure'],
    ['not-disclosed', 'did not disclose to CDP in 2026'],
    ['never-disclosed', 'did not disclose to CDP in 2025 or 2026'],
  ];
  for (const [variant, text] of descriptions) {
    it(`explains the ${variant} case in the description`, () => {
      expect(render(variant).textContent).toContain(text);
    });
  }

  // e.g. non-public in 2025 and nothing in 2026: the earlier non-public report isn't mentioned.
  it('does not mention a non-public report when the latest year was not disclosed', () => {
    expect(render('not-disclosed').textContent).not.toContain('not public');
  });
});

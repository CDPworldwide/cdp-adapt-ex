import { Component, Input } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { NoHazardsIconComponent } from '../../../shared/icons';
import type { EdgeCaseBanner, EdgeCaseBannerVariant } from './edge-case-banner.util';

// TODO: swap for the Why Disclose page once product confirms the URL.
export const WHY_DISCLOSE_URL = 'https://www.cdpfoundation.net/en/our-work/cities-states-regions';

interface BannerConfig {
  // alert: purple, for orgs that didn't respond. neutral: gray, for non-public reports.
  tone: 'alert' | 'neutral';
  i18nKey: string;
  href: string;
}

const BANNERS: Record<EdgeCaseBannerVariant, BannerConfig> = {
  'no-hazards': {
    tone: 'alert',
    i18nKey: 'locationCard.hazards.noHazardsBanner',
    href: 'https://data.cdp.net/',
  },
  'non-public': {
    tone: 'neutral',
    i18nKey: 'locationCard.hazards.reportNotPublicBanner',
    href: WHY_DISCLOSE_URL,
  },
  'latest-non-public': {
    tone: 'neutral',
    i18nKey: 'locationCard.hazards.latestReportNotPublicBanner',
    href: WHY_DISCLOSE_URL,
  },
  'latest-not-disclosed': {
    tone: 'alert',
    i18nKey: 'locationCard.hazards.latestNotDisclosedBanner',
    href: WHY_DISCLOSE_URL,
  },
  'not-disclosed': {
    tone: 'alert',
    i18nKey: 'locationCard.hazards.notDisclosedBanner',
    href: WHY_DISCLOSE_URL,
  },
  'never-disclosed': {
    tone: 'alert',
    i18nKey: 'locationCard.hazards.noReportAvailableBanner',
    href: WHY_DISCLOSE_URL,
  },
};

// Disclosure edge-case banner shown atop the Hazards and Government Actions tabs.
@Component({
  selector: 'app-edge-case-banner',
  standalone: true,
  imports: [TranslateModule, NoHazardsIconComponent],
  templateUrl: './edge-case-banner.component.html',
})
export class EdgeCaseBannerComponent {
  @Input({ required: true }) banner!: EdgeCaseBanner;

  get config(): BannerConfig {
    return BANNERS[this.banner.variant];
  }

  get isAlert(): boolean {
    return this.config.tone === 'alert';
  }
}

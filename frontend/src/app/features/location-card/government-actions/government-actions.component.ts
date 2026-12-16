import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { A11yModule } from '@angular/cdk/a11y';
import { TranslateModule } from '@ngx-translate/core';
import { ActionStatus, ActionStatusEnum } from '@pac-api/client';
import type {
  ActionsTab,
  AdaptationAction,
  AdaptationGoal,
  Hazard,
  ProjectSeekingFunding,
} from '@pac-api/client';

import { HazardIconComponent } from '../../../shared/components/hazard-icon/hazard-icon.component';
import { CardCarouselComponent } from '../../../shared/components/card-carousel/card-carousel.component';
import { EdgeCaseBannerComponent } from '../edge-case-banner/edge-case-banner.component';
import {
  showsPublicDisclosure,
  type EdgeCaseBanner,
} from '../edge-case-banner/edge-case-banner.util';
import { AdaptationActionDetailComponent } from './adaptation-action-detail/adaptation-action-detail.component';
import { AdaptationGoalDetailComponent } from './adaptation-goal-detail/adaptation-goal-detail.component';
import { ProjectSeekingFundingDetailComponent } from './project-seeking-funding-detail/project-seeking-funding-detail.component';
import { ActionsSummaryComponent } from './actions-summary/actions-summary.component';
import { ProtectedTranslationHtmlPipe } from '../../../shared/pipes/protected-translation-html.pipe';
import { splitTitleAtLastColon } from '../../../shared/utils/title.util';
import type { HazardSummaryRow, DetailItemType } from './government-actions.types';
import { AnalyticsService } from '../../../core/analytics/analytics.service';
import { actionItemProperties } from '../../../core/analytics/analytics-events';

export type { HazardSummaryRow, DetailItemType };

@Component({
  selector: 'app-government-actions',
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    HazardIconComponent,
    CardCarouselComponent,
    EdgeCaseBannerComponent,
    AdaptationActionDetailComponent,
    AdaptationGoalDetailComponent,
    ProjectSeekingFundingDetailComponent,
    ActionsSummaryComponent,
    ProtectedTranslationHtmlPipe,
    A11yModule,
  ],
  templateUrl: './government-actions.component.html',
  styleUrls: ['./government-actions.component.css'],
})
export class GovernmentActionsComponent implements OnChanges {
  @Input() data: ActionsTab | null = null;
  // Mirrors the Hazards-tab disclosure banner; null for normal disclosers.
  @Input() banner: EdgeCaseBanner | null = null;
  @Input() locationId: number | string | null | undefined;
  @Input() locationName: string = '';
  @Input() countryName: string = '';
  @Input() disclosureYear: number | null | undefined;
  @Input() selectedFilter: string | null = null;
  @Output() selectedFilterChange = new EventEmitter<string | null>();

  summaryRows: HazardSummaryRow[] = [];
  totalGoals: number = 0;
  totalActions: number = 0;
  totalProjects: number = 0;
  filteredGoals: AdaptationGoal[] = [];
  filteredActions: AdaptationAction[] = [];
  filteredProjects: ProjectSeekingFunding[] = [];

  get showDisclosureSource(): boolean {
    return !!this.disclosureYear && showsPublicDisclosure(this.banner);
  }

  get isAllEmpty(): boolean {
    return this.totalGoals === 0 && this.totalActions === 0 && this.totalProjects === 0;
  }

  selectedType: DetailItemType | null = null;
  selectedItem: AdaptationGoal | AdaptationAction | ProjectSeekingFunding | null = null;
  private previousFocus: HTMLElement | null = null;

  constructor(private posthog: AnalyticsService) {}

  get selectedAction(): AdaptationAction {
    return this.selectedItem as AdaptationAction;
  }

  get selectedGoal(): AdaptationGoal {
    return this.selectedItem as AdaptationGoal;
  }

  get selectedProject(): ProjectSeekingFunding {
    return this.selectedItem as ProjectSeekingFunding;
  }

  formatFinanceModel(model: string | string[] | undefined | null): string {
    if (!model) return '';
    return Array.isArray(model) ? model.join(', ') : (model as string);
  }

  splitTitleAtLastColon = splitTitleAtLastColon;

  ngOnChanges(changes: SimpleChanges): void {
    const dataChanged = !!changes['data'] && !!this.data;
    const filterChanged = !!changes['selectedFilter'];

    if (dataChanged && !filterChanged) {
      this.selectedFilter = null;
    }

    if (dataChanged || filterChanged) {
      this.calculateSummary();
    }
  }

  private calculateSummary(): void {
    if (!this.data) return;

    const summaryMap = new Map<string, HazardSummaryRow>();

    const getHazardKey = (hazard: Hazard): string =>
      `${hazard.hazardType}|${hazard.otherHazardDetails || ''}`;

    const getRow = (hazard: Hazard): HazardSummaryRow => {
      const key = getHazardKey(hazard);
      if (!summaryMap.has(key)) {
        summaryMap.set(key, { hazard, goalsCount: 0, actionsCount: 0, icon: hazard.hazardType });
      }
      return summaryMap.get(key)!;
    };

    this.data.goals?.forEach((goal: AdaptationGoal) => {
      goal.hazardsAddressed?.forEach((hazard: Hazard) => getRow(hazard).goalsCount++);
    });

    this.data.actions?.forEach((action: AdaptationAction) => {
      action.hazardsAddressed?.forEach((hazard: Hazard) => getRow(hazard).actionsCount++);
    });

    this.summaryRows = Array.from(summaryMap.values());
    this.totalGoals = this.data.goals?.length || 0;
    this.totalActions = this.data.actions?.length || 0;
    this.totalProjects = this.data.projects?.length || 0;
    this.applyFilter();
  }

  onFilterChanged(hazardKey: string | null): void {
    this.selectedFilter = hazardKey;
    this.applyFilter();
    this.selectedFilterChange.emit(hazardKey);
  }

  private applyFilter(): void {
    if (!this.data) return;

    if (!this.selectedFilter) {
      this.filteredGoals = this.data.goals || [];
      this.filteredActions = this.data.actions || [];
      this.filteredProjects = this.data.projects || [];
      return;
    }

    const [hazardType, otherDetails] = this.selectedFilter.split('|');
    const matches = (hazards?: Hazard[]) =>
      hazards?.some(
        (h: Hazard) => h.hazardType === hazardType && (h.otherHazardDetails || '') === otherDetails,
      ) ?? false;

    this.filteredGoals = (this.data.goals || []).filter((g: AdaptationGoal) =>
      matches(g.hazardsAddressed),
    );
    this.filteredActions = (this.data.actions || []).filter((a: AdaptationAction) =>
      matches(a.hazardsAddressed),
    );
    this.filteredProjects = this.data.projects || [];
  }

  selectItem(
    type: DetailItemType,
    item: AdaptationGoal | AdaptationAction | ProjectSeekingFunding,
  ): void {
    this.previousFocus = document.activeElement as HTMLElement;
    this.selectedType = type;
    this.selectedItem = item;

    const properties = {
      ...this.locationContextProperties(),
      ...actionItemProperties(type, item),
    };

    if (type === 'action') {
      this.posthog.capture('government_action_opened', properties);
    } else if (type === 'project') {
      this.posthog.capture('funding_project_opened', properties);
    } else {
      this.posthog.capture('adaptation_goal_opened', properties);
    }
  }

  closeDetail(): void {
    this.selectedType = null;
    this.selectedItem = null;
    setTimeout(() => this.previousFocus?.focus());
  }

  // TODO: Differentiate between status for adaptation action and status for project seeking funding.
  getStatusClass(status: ActionStatus | null | undefined): string {
    if (!status) {
      return 'bg-gray-400 text-white';
    }

    const s = status.statusType;

    switch (true) {
      case s === ActionStatusEnum.SCOPING:
      case s === ActionStatusEnum.PRE_FEASIBILITY_STUDY:
      case s.startsWith('FEASIBILITY'):
        return 'bg-gray-400 text-white';

      case s.startsWith('IMPLEMENTATION'):
        return 'bg-green-500 text-white';

      case s.startsWith('ACTION_IN_OPERATION'):
        return 'bg-blue-400 text-white';

      default:
        return 'bg-gray-400 text-white';
    }
  }

  private locationContextProperties(): Record<string, string | number | null | undefined> {
    return {
      location_id: this.locationId == null ? undefined : this.locationId,
      location_name: this.locationName,
      country: this.countryName,
      disclosure_year: this.disclosureYear ?? undefined,
    };
  }
}

import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { AppHeaderComponent } from '../../shared/app-header/app-header';

interface HazardLayer {
  id: string;
}

@Component({
  selector: 'app-methodology',
  standalone: true,
  imports: [CommonModule, TranslateModule, AppHeaderComponent],
  templateUrl: './methodology.html',
  styleUrls: ['./methodology.css'],
})
export class MethodologyComponent {
  readonly hazardLayers: HazardLayer[] = [
    { id: 'waterStress' },
    { id: 'flooding' },
    { id: 'fireWeather' },
    { id: 'extremeHeat' },
    { id: 'extremeCold' },
    { id: 'extremePrecipitation' },
    { id: 'soilDegradation' },
  ];

  private readonly openAccordions = signal<Set<string>>(new Set());

  isOpen(id: string): boolean {
    return this.openAccordions().has(id);
  }

  toggle(id: string): void {
    this.openAccordions.update((set) => {
      const next = new Set(set);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }
}

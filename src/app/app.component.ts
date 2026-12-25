import { ChangeDetectionStrategy, Component, OnInit, computed, signal } from '@angular/core';
import {
  GlobusArcsMode,
  GlobusDataset,
  GlobusDatasetEntry,
  GlobusPin,
  GlobusThemeId,
} from '@lemon/globus-contracts';
import { datasetToGlobusPins } from '@lemon/globus-core';
import { GlobusViewComponent } from '@lemon/globus-angular';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [GlobusViewComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.component.html',
})
export class AppComponent implements OnInit {
  readonly dataset = signal<GlobusDataset | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly inspectedPin = signal<GlobusPin<GlobusDatasetEntry> | null>(null);

  readonly pins = computed<readonly GlobusPin<GlobusDatasetEntry>[]>(() => {
    const ds = this.dataset();
    return ds ? datasetToGlobusPins(ds) : [];
  });

  readonly defaultTheme = computed<GlobusThemeId>(() => this.dataset()?.defaultTheme ?? 'realistic');
  readonly defaultArcsMode = computed<GlobusArcsMode>(() => this.dataset()?.defaultArcsMode ?? 'route');
  readonly badgeText = computed(() => `🌍 ${this.dataset()?.title || 'Хроника 2026'}`);

  ngOnInit(): void {
    void this.loadDataset();
  }

  onInspectPin(pin: GlobusPin): void {
    this.inspectedPin.set(pin as GlobusPin<GlobusDatasetEntry>);
  }

  closeModal(): void {
    this.inspectedPin.set(null);
  }

  private async loadDataset(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const res = await fetch('/data/overview-2026.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as GlobusDataset;
      this.dataset.set(json);
    } catch (err) {
      this.error.set(`Не удалось загрузить overview-2026.json: ${String(err)}`);
    } finally {
      this.loading.set(false);
    }
  }
}

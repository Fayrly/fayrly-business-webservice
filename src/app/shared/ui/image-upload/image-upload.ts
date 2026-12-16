import { Component, inject, input, output, signal } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { EventService } from '../../../core/api/event.service';
import { errorMessage } from '../../../core/util/errors';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

@Component({
  selector: 'app-image-upload',
  imports: [LucideAngularModule],
  template: `
    <div class="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-3">
      @if (value()) {
        <div class="flex flex-wrap items-center gap-3">
          <img
            [src]="value()"
            [alt]="alt()"
            class="h-20 w-28 shrink-0 rounded-lg bg-white object-cover"
          />
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="btn-secondary"
              [disabled]="busy()"
              (click)="picker.click()"
            >
              @if (busy()) {
                <lucide-icon
                  name="loader-circle"
                  class="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              } @else {
                <lucide-icon name="upload" class="h-4 w-4" aria-hidden="true" />
              }
              {{ busy() ? 'Mengunggah…' : 'Ganti gambar' }}
            </button>
            <button
              type="button"
              class="btn-quiet text-crimson-700"
              [disabled]="busy()"
              (click)="remove()"
            >
              <lucide-icon name="trash-2" class="h-4 w-4" aria-hidden="true" />
              Hapus
            </button>
          </div>
        </div>
      } @else {
        <div class="flex flex-wrap items-center gap-3">
          <button
            type="button"
            class="btn-secondary"
            [disabled]="busy()"
            (click)="picker.click()"
          >
            @if (busy()) {
              <lucide-icon
                name="loader-circle"
                class="h-4 w-4 animate-spin"
                aria-hidden="true"
              />
            } @else {
              <lucide-icon name="upload" class="h-4 w-4" aria-hidden="true" />
            }
            {{ busy() ? 'Mengunggah…' : 'Unggah gambar' }}
          </button>
          <span class="text-xs text-slate-500">JPG, PNG, atau WebP · maks. 5 MB</span>
        </div>
      }

      <input
        #picker
        type="file"
        class="sr-only"
        accept="image/jpeg,image/png,image/webp"
        [disabled]="busy()"
        (change)="onPick($event)"
      />

      @if (error()) {
        <p class="field-error">{{ error() }}</p>
      }
    </div>
  `,
})
export class ImageUpload {
  private readonly eventsApi = inject(EventService);

  readonly value = input('');
  readonly alt = input('Pratinjau gambar');
  readonly valueChange = output<string>();

  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected onPick(event: globalThis.Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file || this.busy()) {
      return;
    }
    this.error.set(null);
    if (!ALLOWED_TYPES.includes(file.type)) {
      this.error.set('Gunakan gambar JPG, PNG, atau WebP.');
      return;
    }
    if (file.size > MAX_BYTES) {
      this.error.set('Ukuran gambar maksimal 5 MB.');
      return;
    }
    if (file.size === 0) {
      this.error.set('Berkas gambar kosong. Pilih gambar lain.');
      return;
    }
    this.busy.set(true);
    this.eventsApi.uploadImage(file).subscribe({
      next: ({ data }) => {
        this.busy.set(false);
        this.valueChange.emit(data.url);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(errorMessage(error));
      },
    });
  }

  protected remove(): void {
    if (this.busy()) {
      return;
    }
    this.error.set(null);
    this.valueChange.emit('');
  }
}

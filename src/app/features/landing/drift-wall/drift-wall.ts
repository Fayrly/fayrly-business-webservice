import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  input,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';

export interface DriftWallItem {
  image: string;
  title?: string;
}

interface WallTile extends DriftWallItem {
  id: string;
}

interface ColumnMeta {
  copyHeight: number;
  copies: number;
}

const PREFERS_REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

const columnFactor = (index: number, variance: number): number => {
  const pseudo = ((index * 0.6180339887 + 0.35) % 1) * 2 - 1;
  return 1 + variance * pseudo;
};

@Component({
  selector: 'app-drift-wall',
  templateUrl: './drift-wall.html',
  styleUrl: './drift-wall.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DriftWall implements AfterViewInit, OnDestroy {
  readonly items = input<DriftWallItem[]>([]);
  readonly label = input('Galeri momen event');
  readonly columns = input(5);
  readonly tileWidth = input(200);
  readonly tileHeight = input(132);
  readonly gap = input(18);
  readonly radius = input(14);
  readonly tilt = input(16);
  readonly turn = input(-14);
  readonly roll = input(0);
  readonly perspective = input(1200);
  readonly depth = input(120);
  readonly speed = input(42);
  readonly direction = input<'up' | 'down'>('up');
  readonly variance = input(0.45);
  readonly parallax = input(0.6);
  readonly pauseOnHover = input(false);
  readonly lift = input(64);
  readonly fade = input(0.6);
  readonly dim = input(0.55);
  readonly grayscale = input(false);
  readonly overlayColor = input('#060010');

  private readonly container = viewChild<ElementRef<HTMLElement>>('container');
  private readonly plane = viewChild<ElementRef<HTMLElement>>('plane');
  private readonly tracks = viewChildren<ElementRef<HTMLElement>>('track');

  protected readonly activeId = signal<string | null>(null);
  protected readonly reduced = signal(false);
  private readonly height = signal(600);

  private raf = 0;
  private lastTs: number | null = null;
  private offsets: number[] = [];
  private velocities: number[] = [];
  private hoveredCol = -1;
  private wallHovered = false;
  private pointer = { x: 0, y: 0 };
  private damped = { x: 0, y: 0 };
  private resizeObserver?: ResizeObserver;
  private motionQuery?: MediaQueryList;

  private readonly unit = computed(() => this.tileHeight() + this.gap());

  private readonly columnItems = computed<DriftWallItem[][]>(() => {
    const count = Math.max(1, this.columns());
    const cols: DriftWallItem[][] = Array.from({ length: count }, () => []);
    const items = this.items();
    items.forEach((item, index) => cols[index % count].push(item));
    return cols.map((col) => (col.length ? col : items.slice(0, 1)));
  });

  protected readonly columnMeta = computed<ColumnMeta[]>(() =>
    this.columnItems().map((col) => {
      const copyHeight = Math.max(this.unit(), col.length * this.unit());
      const copies = Math.max(2, Math.ceil((this.height() * 1.6) / copyHeight) + 1);
      return { copyHeight, copies };
    }),
  );

  protected readonly wallColumns = computed<WallTile[][]>(() =>
    this.columnItems().map((col, c) =>
      Array.from({ length: this.columnMeta()[c].copies }, (_, copy) =>
        col.map((item, index) => ({ ...item, id: `${c}-${copy}-${index}` })),
      ).flat(),
    ),
  );

  constructor() {
    if (typeof window !== 'undefined') {
      this.reduced.set(window.matchMedia(PREFERS_REDUCED_MOTION).matches);
    }

    effect(() => {
      const metas = this.columnMeta();
      this.offsets = metas.map((meta, c) => meta.copyHeight * ((c * 0.37) % 1));
      this.velocities = metas.map(() => 0);
    });
  }

  ngAfterViewInit(): void {
    const el = this.container()?.nativeElement;
    if (el) {
      this.resizeObserver = new ResizeObserver(([entry]) => {
        this.height.set(entry.contentRect.height || 600);
      });
      this.resizeObserver.observe(el);
    }

    this.motionQuery = window.matchMedia(PREFERS_REDUCED_MOTION);
    this.motionQuery.addEventListener('change', this.onMotionPreference);
    this.raf = requestAnimationFrame(this.animate);
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.raf);
    this.resizeObserver?.disconnect();
    this.motionQuery?.removeEventListener('change', this.onMotionPreference);
  }

  protected onPointerMove(event: PointerEvent): void {
    const rect = this.container()?.nativeElement.getBoundingClientRect();
    if (!rect || this.reduced()) return;
    this.pointer = {
      x: (event.clientX - rect.left) / rect.width - 0.5,
      y: (event.clientY - rect.top) / rect.height - 0.5,
    };
  }

  protected onPointerEnter(): void {
    this.wallHovered = true;
  }

  protected onPointerLeave(): void {
    this.wallHovered = false;
    this.pointer = { x: 0, y: 0 };
    this.release();
  }

  protected activate(id: string, col: number): void {
    this.activeId.set(id);
    this.hoveredCol = col;
  }

  protected release(): void {
    this.activeId.set(null);
    this.hoveredCol = -1;
  }

  private readonly onMotionPreference = (event: MediaQueryListEvent): void => {
    this.reduced.set(event.matches);
  };

  private applyPlaneTransform(px: number, py: number): void {
    const plane = this.plane()?.nativeElement;
    if (!plane) return;
    plane.style.transform =
      `translate(-50%, -50%) scale(1.18) ` +
      `rotateX(${this.tilt() + py}deg) rotateY(${this.turn() + px}deg) rotateZ(${this.roll()}deg) ` +
      `translateZ(${-this.depth()}px)`;
  }

  private readonly animate = (ts: number): void => {
    const previous = this.lastTs;
    this.lastTs = ts;
    const dt = previous === null ? 0 : Math.min(0.05, Math.max(0, ts - previous) / 1000);

    const maxTilt = this.parallax() * 8;
    const damp = 1 - Math.exp(-dt / 0.12);
    this.damped.x += (this.pointer.x * maxTilt - this.damped.x) * damp;
    this.damped.y += (-this.pointer.y * maxTilt - this.damped.y) * damp;
    this.applyPlaneTransform(this.damped.x, this.damped.y);

    const metas = this.columnMeta();
    const tracks = this.tracks();

    if (this.reduced()) {
      for (let c = 0; c < tracks.length; c++) {
        const meta = metas[c];
        if (!meta) continue;
        tracks[c].nativeElement.style.transform = `translate3d(0, ${-(this.offsets[c] ?? 0)}px, 0)`;
      }
    } else {
      const dirSign = this.direction() === 'up' ? 1 : -1;
      for (let c = 0; c < tracks.length; c++) {
        const meta = metas[c];
        if (!meta) continue;
        const paused = this.wallHovered && this.pauseOnHover();
        const factor = paused || this.hoveredCol === c ? 0 : 1;
        const altSign = c % 2 === 0 ? 1 : -1;
        const target = this.speed() * columnFactor(c, this.variance()) * dirSign * altSign * factor;

        const ease = 1 - Math.exp(-dt / (target === 0 ? 0.16 : 0.28));
        const velocity = (this.velocities[c] ?? 0) + (target - (this.velocities[c] ?? 0)) * ease;
        this.velocities[c] = velocity;

        const raw = (this.offsets[c] ?? 0) + velocity * dt;
        const next = ((raw % meta.copyHeight) + meta.copyHeight) % meta.copyHeight;
        this.offsets[c] = next;

        tracks[c].nativeElement.style.transform = `translate3d(0, ${-next}px, 0)`;
      }
    }

    this.raf = requestAnimationFrame(this.animate);
  };
}
import { CommonModule, DOCUMENT } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { forkJoin } from 'rxjs';
import { EventService } from '../../core/api/event.service';
import { ReviewService } from '../../core/api/review.service';
import { Event as EventModel, EventType } from '../../core/models/event.model';
import { Review } from '../../core/models/review.model';
import { formatEventDate } from '../../core/util/format';

type FeatureTint = 'mint' | 'amber' | 'crimson' | 'sky';

interface FeatureCard {
  image: string;
  title: string;
  desc: string;
  posterTitle: string;
  details: string[];
  tint: FeatureTint;
  wide?: boolean;
  payments?: boolean;
}

interface StatTargets {
  creators: number;
  events: number;
}

type ShowcaseFilter = 'all' | EventType;

const COUNT_UP_MS = 900;
const HERO_WORD_MS = 2600;
const AVATAR_COLORS = ['bg-mint-700', 'bg-crimson-500', 'bg-mint-500', 'bg-mint-900'];
const SERVICE_FEE_RATE = 0.035;
const MIN_SERVICE_FEE = 500000;
const TYPE_LABEL: Record<EventType, string> = {
  concert: 'Konser',
  charity: 'Amal',
  community: 'Komunitas',
};
const TINT_CLASS: Record<FeatureTint, string> = {
  mint: 'bg-mint-50',
  amber: 'bg-amber-50',
  crimson: 'bg-crimson-50',
  sky: 'bg-sky-50',
};
const PAYMENT_METHODS = ['BCA', 'BNI', 'BRI', 'Mandiri', 'Permata', 'QRIS', 'GoPay'];

const rupiahFormat = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});
const numberFormat = new Intl.NumberFormat('id-ID');

const FEATURES: FeatureCard[] = [
  {
    image: 'overview.jpg',
    title: 'Ringkasan Bisnis',
    posterTitle: 'Lihat gambaran besarnya.',
    desc: 'Satu pandangan untuk memahami aktivitas dan performa eventmu.',
    details: [
      'Pantau event aktif, draf, kapasitas terjadwal, rating, dan jumlah ulasan.',
      'Temukan pengingat draf, agenda tujuh hari ke depan, dan laporan yang menunggu tinjauan.',
    ],
    tint: 'mint',
    wide: true,
  },
  {
    image: 'events.jpg',
    title: 'Kelola Event',
    posterTitle: 'Panggung milikmu.',
    desc: 'Susun katalog dan kelola perjalanan event dari draf sampai selesai.',
    details: [
      'Cari event berdasarkan judul dan saring katalog berdasarkan status.',
      'Terbitkan, mulai, selesaikan, atau batalkan event sesuai status dan izin akun.',
    ],
    tint: 'amber',
  },
  {
    image: 'create.jpg',
    title: 'Buat & Ubah Event',
    posterTitle: 'Ide jadi nyata.',
    desc: 'Siapkan detail event melalui formulir bertahap yang mudah diikuti.',
    details: [
      'Lengkapi sampul, deskripsi, lokasi, jadwal, kapasitas, dan rentang harga tiket.',
      'Periksa pratinjau sebelum menyimpan draf atau menerbitkan event.',
    ],
    tint: 'mint',
  },
  {
    image: 'schedule.jpg',
    title: 'Jadwal',
    posterTitle: 'Setiap momen, terencana.',
    desc: 'Lihat agenda event agar persiapan tetap berjalan sesuai rencana.',
    details: [
      'Jelajahi agenda bulanan dalam WIB, dengan filter mendatang, sudah lewat, atau semua.',
      'Pantau jumlah event dalam tujuh dan 30 hari ke depan.',
    ],
    tint: 'sky',
  },
  {
    image: 'tickets.jpg',
    title: 'Harga & Promo',
    posterTitle: 'Harga yang pas.',
    desc: 'Pantau harga event dan tentukan pilihan yang sesuai untuk audiensmu.',
    details: [
      'Lihat ringkasan event gratis dan berbayar beserta harga terendah dan tertinggi.',
      'Ubah harga melalui langkah Tiket pada formulir event.',
    ],
    tint: 'crimson',
  },
  {
    image: 'tickets.jpg',
    title: 'Beragam Metode Pembayaran',
    posterTitle: 'Pembayaran yang mudah.',
    desc: 'Virtual account bank, QRIS, dan e-wallet untuk memudahkan pembeli.',
    details: [
      'Pembeli bisa memilih BCA, BNI, BRI, Mandiri, atau Permata Virtual Account.',
      'QRIS dan GoPay tersedia untuk pembayaran instan lewat Midtrans.',
    ],
    tint: 'amber',
    wide: true,
    payments: true,
  },
  {
    image: 'reviews.jpg',
    title: 'Ulasan',
    posterTitle: 'Dengar cerita mereka.',
    desc: 'Jadikan pengalaman peserta sebagai masukan untuk event berikutnya.',
    details: [
      'Lihat rating rata-rata dan jumlah ulasan pada event yang dipilih.',
      'Baca komentar, rating, tanggal, dan foto yang dibagikan peserta.',
    ],
    tint: 'sky',
  },
  {
    image: 'reports.jpg',
    title: 'Laporan',
    posterTitle: 'Cerita di balik event.',
    desc: 'Rangkum hasil kegiatan dan kelola proses tinjauan laporan.',
    details: [
      'Buat draf laporan dengan periode, ringkasan, dan metrik kegiatan.',
      'Kirim laporan untuk ditinjau; persetujuan atau penolakan mengikuti izin peninjau.',
    ],
    tint: 'mint',
  },
  {
    image: 'security.jpg',
    title: 'Akun & Keamanan',
    posterTitle: 'Tetap dalam kendali.',
    desc: 'Kenali akses akunmu dan jaga keamanan saat mengelola event.',
    details: [
      'Lihat profil, status akun, peran, serta daftar izin yang dimiliki.',
      'Ubah kata sandi dan keluar dari dashboard dengan mudah.',
    ],
    tint: 'amber',
    wide: true,
  },
];

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink, LucideAngularModule],
  templateUrl: './landing.html',
  styleUrl: './landing.css',
})
export class LandingPage implements AfterViewInit, OnDestroy {
  private readonly eventsService = inject(EventService);
  private readonly reviewsService = inject(ReviewService);
  private readonly document = inject(DOCUMENT);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private previousOverflow = '';
  private heroTimer?: number;

  @ViewChild('statsSection') private statsSection?: ElementRef<HTMLElement>;
  @ViewChild('featureDialog') private featureDialog!: ElementRef<HTMLDialogElement>;
  @ViewChild('showcaseTrack') private showcaseTrack?: ElementRef<HTMLElement>;
  @ViewChild('priceInput') private priceInput?: ElementRef<HTMLInputElement>;

  protected readonly events = signal<EventModel[]>([]);
  protected readonly reviews = signal<Review[]>([]);
  protected readonly selectedFeature = signal<FeatureCard | null>(null);
  protected readonly menuOpen = signal(false);
  protected readonly heroWordIndex = signal(0);
  protected readonly showcaseFilter = signal<ShowcaseFilter>('all');
  protected readonly calcPrice = signal(50000);
  protected readonly calcQty = signal(100);

  protected readonly targets = signal<StatTargets>({ creators: 0, events: 0 });
  protected readonly displayed = signal<StatTargets>({ creators: 0, events: 0 });

  protected readonly heroWords = [
    'konser musik?',
    'kegiatan amal?',
    'acara komunitas?',
    'workshop seru?',
    'event lari 10k?',
  ];

  protected readonly organizers = [
    { name: 'Pestapora', image: 'pestapora.png', width: 1055, height: 220, compact: false },
    { name: 'The Sounds Project', image: 'the-sounds-project.png', width: 631, height: 335, compact: false },
    { name: 'Ancol', image: 'ancol.png', width: 1000, height: 325, compact: false },
    { name: 'Zodiac', image: 'zodiac.png', width: 1183, height: 247, compact: false },
    { name: 'Logo organizer dengan monogram', image: 'organizer-05.png', width: 420, height: 466, compact: true },
    { name: 'Logo organizer dengan simbol lingkaran', image: 'organizer-06.png', width: 800, height: 718, compact: true },
  ];

  protected readonly features = FEATURES;
  protected readonly paymentMethods = PAYMENT_METHODS;

  protected readonly filters: { value: ShowcaseFilter; label: string }[] = [
    { value: 'all', label: 'Semua' },
    { value: 'concert', label: 'Konser' },
    { value: 'charity', label: 'Amal' },
    { value: 'community', label: 'Komunitas' },
  ];

  protected readonly liveEvents = computed(() =>
    this.events()
      .filter((event) => event.status === 'published' || event.status === 'ongoing')
      .sort((a, b) => a.starts_at.localeCompare(b.starts_at)),
  );

  protected readonly showcase = computed(() => {
    const filter = this.showcaseFilter();
    const list = this.liveEvents();
    const filtered = filter === 'all' ? list : list.filter((event) => event.type === filter);
    return filtered.slice(0, 12);
  });

  protected readonly eventTicker = computed(() =>
    this.liveEvents()
      .slice(0, 5)
      .map((event) => event.title),
  );

  protected readonly heroImages = computed(() => {
    const covers = this.liveEvents()
      .map((event) => event.cover_image_url)
      .filter((url): url is string => Boolean(url))
      .slice(0, 2);
    const images = [...covers];
    for (const feature of FEATURES) {
      if (images.length >= 2) break;
      images.push(`/features/${feature.image}`);
    }
    return images;
  });

  protected readonly testimonials = computed(() =>
    this.reviews()
      .filter((review) => review.body.trim().length > 40)
      .slice(0, 3),
  );

  protected readonly calcTotal = computed(
    () => Math.max(0, this.calcPrice()) * Math.max(0, this.calcQty()),
  );

  protected readonly calcFee = computed(() => {
    const total = this.calcTotal();
    if (total <= 0) return 0;
    return Math.min(total, Math.max(Math.round(total * SERVICE_FEE_RATE), MIN_SERVICE_FEE));
  });

  protected readonly calcIncome = computed(() => this.calcTotal() - this.calcFee());

  private dataReady = false;
  private sectionVisible = false;
  private animated = false;

  constructor() {
    forkJoin({
      events: this.eventsService.listPublic({ page: 1, pageSize: 100 }),
      reviews: this.reviewsService.listPublic(1, 100),
    }).subscribe({
      next: ({ events, reviews }) => {
        this.events.set(events.data);
        this.reviews.set(reviews.data);
        const live = events.data.filter(
          (event) => event.status === 'published' || event.status === 'ongoing',
        );
        this.targets.set({
          creators: new Set(live.map((event) => event.organizer_name).filter(Boolean)).size,
          events: live.length,
        });
        this.dataReady = true;
        this.maybeAnimate();
      },
      error: () => {
        this.dataReady = true;
      },
    });
  }

  ngAfterViewInit(): void {
    this.heroTimer = window.setInterval(
      () => this.heroWordIndex.update((index) => (index + 1) % this.heroWords.length),
      HERO_WORD_MS,
    );

    const el = this.statsSection?.nativeElement;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          this.sectionVisible = true;
          this.maybeAnimate();
          observer.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(el);
  }

  ngOnDestroy(): void {
    if (this.heroTimer !== undefined) {
      window.clearInterval(this.heroTimer);
    }
    if (this.selectedFeature()) {
      this.onFeatureClosed();
    }
  }

  protected typeLabel(type: EventType): string {
    return TYPE_LABEL[type] ?? type;
  }

  protected eventDate(event: EventModel): string {
    return formatEventDate(event.starts_at);
  }

  protected tintClass(tint: FeatureTint): string {
    return TINT_CLASS[tint];
  }

  protected money(value: number): string {
    return rupiahFormat.format(value);
  }

  protected count(value: number): string {
    return numberFormat.format(value);
  }

  protected avatarColor(index: number): string {
    return AVATAR_COLORS[index % AVATAR_COLORS.length];
  }

  protected initialOf(name: string): string {
    return name.trim().charAt(0).toUpperCase() || '?';
  }

  protected selectCategory(filter: ShowcaseFilter): void {
    this.showcaseFilter.set(filter);
    this.showcaseTrack?.nativeElement.scrollTo({ left: 0 });
  }

  protected scrollShowcase(direction: -1 | 1): void {
    this.showcaseTrack?.nativeElement.scrollBy({ left: direction * 300, behavior: 'smooth' });
  }

  protected focusCalculator(): void {
    this.priceInput?.nativeElement.focus();
    this.priceInput?.nativeElement.select();
  }

  protected onCalcPrice(event: Event): void {
    this.calcPrice.set(this.readNumber(event));
  }

  protected onCalcQty(event: Event): void {
    this.calcQty.set(this.readNumber(event));
  }

  protected openFeature(feature: FeatureCard): void {
    this.selectedFeature.set(feature);
    this.changeDetector.detectChanges();
    this.previousOverflow = this.document.documentElement.style.overflow;
    this.document.documentElement.style.overflow = 'hidden';
    this.featureDialog.nativeElement.showModal();
    this.featureDialog.nativeElement.scrollTop = 0;
  }

  protected closeFeature(): void {
    this.featureDialog.nativeElement.close();
  }

  protected onFeatureClosed(): void {
    this.document.documentElement.style.overflow = this.previousOverflow;
    this.selectedFeature.set(null);
  }

  protected closeFeatureOnBackdrop(event: MouseEvent): void {
    const dialog = this.featureDialog.nativeElement;
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    ) {
      this.closeFeature();
    }
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  private readNumber(event: Event): number {
    const value = Number((event.target as HTMLInputElement).value);
    return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  }

  private maybeAnimate(): void {
    if (!this.dataReady || !this.sectionVisible || this.animated) return;
    this.animated = true;
    const target = this.targets();
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / COUNT_UP_MS);
      const eased = 1 - Math.pow(1 - progress, 3);
      this.displayed.set({
        creators: Math.round(target.creators * eased),
        events: Math.round(target.events * eased),
      });
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}

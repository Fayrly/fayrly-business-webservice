import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, OnDestroy, signal } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { DriftWall } from './drift-wall/drift-wall';
import {
  CATEGORIES,
  CITIES,
  COMMUNITIES,
  CONCERT_MOMENTS,
  FOOTER_LINKS,
  HERO_POSTERS,
  HERO_WORDS,
  LEGAL_LINKS,
  ORGANIZERS,
  POPULAR_EVENTS,
  SHOWCASE_EVENTS,
  UPCOMING_MAJOR_EVENTS,
} from './landing.data';

const HERO_WORD_MS = 2600;

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, DriftWall],
  templateUrl: './landing.html',
  styleUrl: './landing.css',
})
export class LandingPage implements AfterViewInit, OnDestroy {
  private heroTimer?: number;
  protected readonly heroWords = HERO_WORDS;
  protected readonly heroPosters = HERO_POSTERS;
  protected readonly cities = CITIES;
  protected readonly concertMoments = CONCERT_MOMENTS;
  protected readonly popularEvents = POPULAR_EVENTS;
  protected readonly showcaseEvents = SHOWCASE_EVENTS;
  protected readonly showcaseIndex = signal(2);
  protected readonly majorEvents = UPCOMING_MAJOR_EVENTS;
  protected readonly communities = COMMUNITIES;
  protected readonly organizers = ORGANIZERS;
  protected readonly organizersReverse = [...ORGANIZERS].reverse();
  protected readonly categories = CATEGORIES;
  protected readonly footerLinks = FOOTER_LINKS;
  protected readonly legalLinks = LEGAL_LINKS;
  protected readonly heroWordIndex = signal(0);
  protected readonly cityIndex = signal(0);

  ngAfterViewInit(): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    this.heroTimer = window.setInterval(
      () => this.heroWordIndex.update((index) => (index + 1) % this.heroWords.length),
      HERO_WORD_MS,
    );
  }

  ngOnDestroy(): void {
    if (this.heroTimer !== undefined) window.clearInterval(this.heroTimer);
  }

  protected nextCity(): void {
    this.cityIndex.update((index) => (index + 1) % this.cities.length);
  }

  protected moveShowcase(direction: number): void {
    this.showcaseIndex.update((index) => (index + direction + this.showcaseEvents.length) % this.showcaseEvents.length);
  }

  protected showcaseOffset(index: number): number {
    const count = this.showcaseEvents.length;
    return (index - this.showcaseIndex() + count + Math.floor(count / 2)) % count - Math.floor(count / 2);
  }
}

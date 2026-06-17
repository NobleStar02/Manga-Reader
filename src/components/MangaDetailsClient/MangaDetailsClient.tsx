/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Star, Bookmark, Calendar, ArrowUpDown, Search, ChevronRight, Eye, Play } from 'lucide-react';
import styles from './MangaDetailsClient.module.css';
import CommentSection from '../CommentSection/CommentSection';
import AuthModal from '../AuthModal/AuthModal';
import AdBanner from '../AdBanner/AdBanner';

interface Chapter {
  id: string;
  chapterNumber: number;
  title: string;
  slug: string;
  views: number;
  createdAt: string | Date;
}

interface Manga {
  id: string;
  title: string;
  alternativeTitle: string;
  slug: string;
  description: string;
  coverUrl: string;
  bannerUrl: string;
  author: string;
  artist: string;
  status: string;
  views: number;
  rating: number;
  tags: string;
}

interface MangaDetailsClientProps {
  manga: Manga;
  chapters: Chapter[];
}

export default function MangaDetailsClient({ manga, chapters }: MangaDetailsClientProps) {
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [userRating, setUserRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [currentAvgRating, setCurrentAvgRating] = useState<number>(manga.rating);
  const [ratingError, setRatingError] = useState<string>('');
  const [ratingSuccess, setRatingSuccess] = useState<string>('');

  const checkLoginAndBookmarks = async () => {
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      if (data.user) {
        setIsLoggedIn(true);
        // Fetch user bookmarks from database
        const libRes = await fetch('/api/profile/library');
        const libData = await libRes.json();
        if (libData && Array.isArray(libData.bookmarks)) {
          const dbIds = libData.bookmarks.map((b: { id: string }) => b.id);
          const local = JSON.parse(localStorage.getItem('manga_bookmarks') || '[]');
          const merged = Array.from(new Set([...local, ...dbIds]));
          localStorage.setItem('manga_bookmarks', JSON.stringify(merged));
          setIsBookmarked(merged.includes(manga.id));
        }

        // Fetch user rating
        const ratingRes = await fetch(`/api/manga/rating?mangaId=${manga.id}`);
        const ratingData = await ratingRes.json();
        if (ratingData && typeof ratingData.userRating === 'number') {
          setUserRating(ratingData.userRating);
        }
      } else {
        setIsLoggedIn(false);
        setUserRating(0);
        const bookmarks = JSON.parse(localStorage.getItem('manga_bookmarks') || '[]');
        setIsBookmarked(bookmarks.includes(manga.id));
      }
    } catch (err) {
      console.error('Check login / bookmarks error:', err);
      const bookmarks = JSON.parse(localStorage.getItem('manga_bookmarks') || '[]');
      setIsBookmarked(bookmarks.includes(manga.id));
    }
  };

  // Sync bookmark and rating state on mount
  useEffect(() => {
    checkLoginAndBookmarks();
  }, [manga.id]);

  // Listen to global auth-change events
  useEffect(() => {
    const handleAuthChange = () => {
      checkLoginAndBookmarks();
    };
    window.addEventListener('auth-change', handleAuthChange);
    return () => {
      window.removeEventListener('auth-change', handleAuthChange);
    };
  }, [manga.id]);

  const toggleBookmark = async () => {
    const bookmarks = JSON.parse(localStorage.getItem('manga_bookmarks') || '[]');
    let updated;
    try {
      if (isBookmarked) {
        updated = bookmarks.filter((id: string) => id !== manga.id);
        if (isLoggedIn) {
          await fetch(`/api/profile/library?mangaId=${manga.id}`, { method: 'DELETE' });
        }
      } else {
        updated = [...bookmarks, manga.id];
        if (isLoggedIn) {
          await fetch('/api/profile/library', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mangaId: manga.id })
          });
        }
      }
      localStorage.setItem('manga_bookmarks', JSON.stringify(updated));
      setIsBookmarked(!isBookmarked);
    } catch (err) {
      console.error('Failed to toggle bookmark:', err);
    }
  };

  const handleRate = async (value: number) => {
    if (!isLoggedIn) {
      setAuthModalOpen(true);
      return;
    }

    setRatingError('');
    setRatingSuccess('');

    try {
      const response = await fetch('/api/manga/rating', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mangaId: manga.id, value }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Bir hata oluştu.');
      }

      setUserRating(data.userRating);
      setCurrentAvgRating(data.rating);
      setRatingSuccess('Puanınız başarıyla kaydedildi!');
      
      // Dispatch rating changes to sync globally
      window.dispatchEvent(new Event('rating-change'));

      setTimeout(() => {
        setRatingSuccess('');
      }, 3000);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Puan verilirken bir hata oluştu.';
      setRatingError(errorMsg);
      setTimeout(() => {
        setRatingError('');
      }, 3000);
    }
  };

  // Filter and sort chapters
  const filteredChapters = useMemo(() => {
    let result = [...chapters];

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (ch) =>
          ch.title.toLowerCase().includes(q) ||
          `bölüm ${ch.chapterNumber}`.includes(q) ||
          ch.chapterNumber.toString().includes(q)
      );
    }

    // Sorting
    result.sort((a, b) => {
      return sortOrder === 'desc'
        ? b.chapterNumber - a.chapterNumber
        : a.chapterNumber - b.chapterNumber;
    });

    return result;
  }, [chapters, searchQuery, sortOrder]);

  const firstChapterSlug = useMemo(() => {
    if (chapters.length === 0) return null;
    const sorted = [...chapters].sort((a, b) => a.chapterNumber - b.chapterNumber);
    return sorted[0].slug;
  }, [chapters]);

  return (
    <div className={styles.detailsPage}>
      {/* Blurred background image backdrop */}
      <div className={styles.backdrop}>
        <img src={manga.bannerUrl} alt="" className={styles.backdropImage} />
        <div className={styles.backdropOverlay} />
      </div>

      <div className={styles.contentWrapper}>
        {/* Main Info section */}
        <section className={styles.mainInfo}>
          <div className={styles.coverWrapper}>
            <img src={manga.coverUrl} alt={manga.title} className={styles.coverImage} />
          </div>

          <div className={styles.infoDetails}>
            <div className={styles.titleSection}>
              <h1 className={styles.title}>{manga.title}</h1>
              {manga.alternativeTitle && (
                <span className={styles.altTitle}>{manga.alternativeTitle}</span>
              )}
            </div>

            {/* Tag Pills */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {manga.tags.split(',').map((tag) => (
                <span
                  key={tag}
                  className="status-badge ongoing"
                  style={{ textTransform: 'none', fontWeight: 600, fontSize: '0.8rem' }}
                >
                  {tag.trim()}
                </span>
              ))}
            </div>

            {/* Metadata Grid */}
            <div className={styles.metaGrid}>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>Yazar / çizer</span>
                <span className={styles.metaValue}>{manga.author} / {manga.artist}</span>
              </div>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>Durum</span>
                <span className={styles.metaValue}>
                  <span className={`status-badge ${manga.status === 'Ongoing' ? 'ongoing' : 'completed'}`}>
                    {manga.status === 'Ongoing' ? 'Güncel' : 'Tamamlandı'}
                  </span>
                </span>
              </div>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>Değerlendirme</span>
                <div className={styles.ratingContainer}>
                  <div className={styles.starRow}>
                    {[1, 2, 3, 4, 5].map((star) => {
                      const isFilled = hoverRating >= star || (!hoverRating && userRating >= star);
                      const isAvgFilled = !hoverRating && !userRating && Math.round(currentAvgRating) >= star;

                      return (
                        <button
                          key={star}
                          type="button"
                          className={`${styles.starBtn} ${isFilled || isAvgFilled ? styles.filled : ''}`}
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(0)}
                          onClick={() => handleRate(star)}
                          title={`${star} Yıldız Ver`}
                        >
                          <Star
                            size={16}
                            fill={isFilled || isAvgFilled ? 'currentColor' : 'none'}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <div className={styles.ratingInfo}>
                    <span className={styles.ratingNumber}>
                      {currentAvgRating.toFixed(1)}
                    </span>
                    {userRating > 0 ? (
                      <span className={styles.userRatingBadge}>({userRating} Puanınız)</span>
                    ) : (
                      <span className={styles.rateTip}>Puan Ver</span>
                    )}
                  </div>
                </div>
                {ratingSuccess && <span className={styles.ratingSuccess}>{ratingSuccess}</span>}
                {ratingError && <span className={styles.ratingError}>{ratingError}</span>}
              </div>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>Okunma</span>
                <span className={styles.metaValue} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Eye size={16} />
                  <span>{manga.views.toLocaleString()}</span>
                </span>
              </div>
            </div>

            {/* Action buttons */}
            <div className={styles.actions}>
              {firstChapterSlug ? (
                <Link href={`/manga/${manga.slug}/${firstChapterSlug}`} className={styles.btnPrimary}>
                  <Play size={18} fill="currentColor" />
                  <span>İlk Bölümü Oku</span>
                </Link>
              ) : (
                <button className={styles.btnPrimary} disabled style={{ opacity: 0.5 }}>
                  Bölüm Bulunmuyor
                </button>
              )}

              <button
                className={`${styles.btnSecondary} ${isBookmarked ? styles.bookmarked : ''}`}
                onClick={toggleBookmark}
              >
                <Bookmark size={18} fill={isBookmarked ? 'currentColor' : 'none'} />
                <span>{isBookmarked ? 'Kütüphanede' : 'Kütüphaneye Ekle'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Synopsis section */}
        <section className={styles.synopsis}>
          <h2 className={styles.synopsisTitle}>Özet</h2>
          <p className={styles.synopsisText}>{manga.description}</p>
        </section>

        {/* Chapter directory section */}
        <section className={styles.chaptersSection}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Bölümler ({chapters.length})</h2>
            
            <div className={styles.controls}>
              {/* Live search chapters */}
              <div className={styles.searchBox}>
                <Search size={16} style={{ color: 'hsl(var(--text-muted))' }} />
                <input
                  type="text"
                  placeholder="Bölüm ara..."
                  className={styles.searchInput}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              {/* Sort toggle */}
              <button
                className={styles.sortBtn}
                onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
                title="Sıralamayı Değiştir"
              >
                <ArrowUpDown size={16} />
                <span>{sortOrder === 'desc' ? 'Yeniden Eskiye' : 'Eskiden Yeniye'}</span>
              </button>
            </div>
          </div>

          <AdBanner slot="manga-details-middle" format="horizontal" />

          <div className={styles.chapterList}>
            {filteredChapters.map((ch) => (
              <Link
                key={ch.id}
                href={`/manga/${manga.slug}/${ch.slug}`}
                className={styles.chapterRow}
              >
                <div className={styles.chapterInfo}>
                  <span className={styles.chapterTitle}>Bölüm {ch.chapterNumber}: {ch.title}</span>
                  <div className={styles.chapterMeta}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Calendar size={12} />
                      {new Date(ch.createdAt).toLocaleDateString('tr-TR')}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Eye size={12} />
                      {ch.views.toLocaleString()}
                    </span>
                  </div>
                </div>
                <ChevronRight className={styles.chapterAction} size={18} />
              </Link>
            ))}

            {filteredChapters.length === 0 && (
              <div style={{ textAlign: 'center', color: 'hsl(var(--text-muted))', padding: '40px 0' }}>
                Bölüm bulunamadı.
              </div>
            )}
          </div>
        </section>

        {/* Dynamic Comments System */}
        <CommentSection mangaId={manga.id} />
      </div>

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}

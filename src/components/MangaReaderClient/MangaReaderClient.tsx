/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ChevronLeft, ChevronRight, ArrowUp, MessageSquare, X, HelpCircle, RefreshCcw, BookOpen } from 'lucide-react';
import ReaderSettings, { ReaderLayout, ReaderWidth, ReaderTheme } from '../ReaderSettings/ReaderSettings';
import CommentSection from '../CommentSection/CommentSection';
import AdBanner from '../AdBanner/AdBanner';
import styles from './MangaReaderClient.module.css';

interface Chapter {
  id: string;
  chapterNumber: number;
  title: string;
  slug: string;
  views: number;
}

interface Manga {
  id: string;
  title: string;
  slug: string;
}

interface MangaReaderClientProps {
  manga: Manga;
  currentChapter: Chapter & { pages: string[] };
  allChapters: (Chapter & { pages?: string })[];
}

export default function MangaReaderClient({
  manga,
  currentChapter,
  allChapters,
}: MangaReaderClientProps) {
  const router = useRouter();

  // State triggers
  const [layout, setLayout] = useState<ReaderLayout>('scroll');
  const [width, setWidth] = useState<ReaderWidth>('medium');
  const [theme, setTheme] = useState<ReaderTheme>('dark');
  const [currentPageIdx, setCurrentPageIdx] = useState(0);
  const [showToolbar, setShowToolbar] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [autoNext, setAutoNext] = useState(true);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isCountdownCancelled, setIsCountdownCancelled] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [readingDirection, setReadingDirection] = useState<'ltr' | 'rtl'>('ltr');
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Sync user defaults and record progress in history database on mount
  useEffect(() => {
    const initUserSessionAndProgress = async () => {
      try {
        const res = await fetch('/api/auth/me');
        const data = await res.json();
        if (data.user) {
          const u = data.user;
          // Apply personalized habits
          if (u.preferredLayout) setLayout(u.preferredLayout as ReaderLayout);
          if (u.preferredWidth) setWidth(u.preferredWidth as ReaderWidth);
          if (u.preferredTheme) setTheme(u.preferredTheme as ReaderTheme);
          if (u.autoNext !== undefined) setAutoNext(u.autoNext);

          // Save history progress dynamically
          await fetch('/api/profile/history', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mangaId: manga.id,
              chapterSlug: currentChapter.slug
            })
          });
        }
      } catch (err) {
        console.error('Failed to initialize session reading habits:', err);
      }
    };

    initUserSessionAndProgress();
  }, [manga.id, currentChapter.slug]);

  // Loaded images state tracking to prevent empty flashing
  const [loadedImages, setLoadedImages] = useState<Record<number, boolean>>({});
  const [imageErrors, setImageErrors] = useState<Record<number, boolean>>({});

  // Reset countdown and image loaded states when chapter changes
  useEffect(() => {
    setCountdown(null);
    setIsCountdownCancelled(false);
    setLoadedImages({});
    setImageErrors({});
    setCurrentPageIdx(0);
    setIsTransitioning(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [currentChapter.slug]);

  const lastScrollY = useRef(0);

  // Sort all chapters in ascending order for index calculations
  const sortedChapters = useMemo(() => {
    return [...allChapters].sort((a, b) => a.chapterNumber - b.chapterNumber);
  }, [allChapters]);

  const currentIdx = useMemo(() => {
    return sortedChapters.findIndex((c) => c.id === currentChapter.id);
  }, [sortedChapters, currentChapter.id]);

  const prevChapter = currentIdx > 0 ? sortedChapters[currentIdx - 1] : null;
  const nextChapter = currentIdx < sortedChapters.length - 1 ? sortedChapters[currentIdx + 1] : null;

  // Sync scroll positioning & navigation hides
  useEffect(() => {
    if (layout !== 'scroll') {
      setScrollProgress(((currentPageIdx + 1) / currentChapter.pages.length) * 100);
      return;
    }

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      // Hide top bar on scroll down, show on scroll up
      if (currentScrollY > 100) {
        if (currentScrollY > lastScrollY.current) {
          setShowToolbar(false);
        } else {
          setShowToolbar(true);
        }
      } else {
        setShowToolbar(true);
      }
      lastScrollY.current = currentScrollY;

      // Show back to top button when scrolled past 400px
      if (currentScrollY > 400) {
        setShowBackToTop(true);
      } else {
        setShowBackToTop(false);
      }

      // Scroll progress percentage calculation
      const totalScrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (totalScrollable > 0) {
        setScrollProgress((currentScrollY / totalScrollable) * 100);
      }

      // Robust check for reaching bottom of page (works across zoom/safe-areas)
      const isNearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 150;
      if (
        isNearBottom &&
        nextChapter &&
        autoNext &&
        countdown === null &&
        !isCountdownCancelled
      ) {
        setCountdown(3);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [layout, currentPageIdx, currentChapter.pages.length, nextChapter, autoNext, countdown, isCountdownCancelled]);

  // Countdown decrement timer hook
  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      if (nextChapter) {
        setIsTransitioning(true);
        router.push(`/manga/${manga.slug}/${nextChapter.slug}`);
      }
      setCountdown(null);
      return;
    }

    const timer = setTimeout(() => {
      setCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown, nextChapter, manga.slug, router]);

  // Trigger autoNext countdown in Page Mode when reaching the final virtual page
  useEffect(() => {
    if (
      layout === 'page' &&
      currentPageIdx === currentChapter.pages.length &&
      nextChapter &&
      autoNext &&
      countdown === null &&
      !isCountdownCancelled
    ) {
      setCountdown(3);
    }
  }, [layout, currentPageIdx, currentChapter.pages.length, nextChapter, autoNext, countdown, isCountdownCancelled]);

  const handleImageLoad = (idx: number) => {
    setLoadedImages((prev) => ({ ...prev, [idx]: true }));
    setImageErrors((prev) => ({ ...prev, [idx]: false }));
  };

  const handleImageError = (idx: number) => {
    setImageErrors((prev) => ({ ...prev, [idx]: true }));
  };

  const retryImageLoad = (idx: number) => {
    setImageErrors((prev) => ({ ...prev, [idx]: false }));
    setLoadedImages((prev) => ({ ...prev, [idx]: false }));
  };

  const handleChapterSelect = (slug: string) => {
    router.push(`/manga/${manga.slug}/${slug}`);
  };

  const handleAutoNextChange = async (val: boolean) => {
    setAutoNext(val);
    try {
      await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ autoNext: val })
      });
    } catch (err) {
      console.error('Failed to save auto-next preference:', err);
    }
  };

  // Keyboard navigation listener (ArrowLeft / ArrowRight directly skips pages and chapters)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || document.activeElement?.getAttribute('contenteditable') === 'true') {
        return;
      }

      if (e.key === 'ArrowLeft') {
        if (layout === 'scroll') {
          if (prevChapter) {
            e.preventDefault();
            handleChapterSelect(prevChapter.slug);
          }
        } else {
          // Single Page Mode
          if (readingDirection === 'rtl') {
            // In RTL, left arrow goes next page
            if (currentPageIdx < currentChapter.pages.length - 1) {
              e.preventDefault();
              setCurrentPageIdx((p) => p + 1);
              window.scrollTo(0, 0);
            } else if (nextChapter) {
              e.preventDefault();
              handleChapterSelect(nextChapter.slug);
            }
          } else {
            // LTR
            if (currentPageIdx > 0) {
              e.preventDefault();
              setCurrentPageIdx((p) => p - 1);
              window.scrollTo(0, 0);
            } else if (prevChapter) {
              e.preventDefault();
              handleChapterSelect(prevChapter.slug);
            }
          }
        }
      } else if (e.key === 'ArrowRight') {
        if (layout === 'scroll') {
          if (nextChapter) {
            e.preventDefault();
            handleChapterSelect(nextChapter.slug);
          }
        } else {
          // Single Page Mode
          if (readingDirection === 'rtl') {
            // In RTL, right arrow goes previous page
            if (currentPageIdx > 0) {
              e.preventDefault();
              setCurrentPageIdx((p) => p - 1);
              window.scrollTo(0, 0);
            } else if (prevChapter) {
              e.preventDefault();
              handleChapterSelect(prevChapter.slug);
            }
          } else {
            // LTR
            if (currentPageIdx < currentChapter.pages.length - 1) {
              e.preventDefault();
              setCurrentPageIdx((p) => p + 1);
              window.scrollTo(0, 0);
            } else if (nextChapter) {
              e.preventDefault();
              handleChapterSelect(nextChapter.slug);
            }
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [prevChapter, nextChapter, layout, currentPageIdx, currentChapter.pages.length, readingDirection]);

  // Lock body scroll when comments drawer popup is open to ensure clean native drawer experience
  useEffect(() => {
    if (showComments) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [showComments]);

  // Instant back to top action (instant teleportation as requested)
  const handleScrollToTop = () => {
    window.scrollTo(0, 0);
  };

  // Interactive toggle comments action (opens popup drawer overlay)
  const handleToggleComments = () => {
    setShowComments(!showComments);
  };

  // Navigating pages inside Single Page mode
  const handlePagePrev = () => {
    if (currentPageIdx > 0) {
      setCurrentPageIdx((p) => p - 1);
      window.scrollTo(0, 0);
    }
  };

  const handlePageNext = () => {
    // If there is a next chapter or it's the end of the manga, allow reaching pages.length (virtual page)
    if (currentPageIdx < currentChapter.pages.length) {
      setCurrentPageIdx((p) => p + 1);
      window.scrollTo(0, 0);
    }
  };

  const triggerTransitionNow = () => {
    if (!nextChapter) return;
    setCountdown(null);
    setIsTransitioning(true);
    router.push(`/manga/${manga.slug}/${nextChapter.slug}`);
  };

  const cancelAutoNextCountdown = () => {
    setCountdown(null);
    setIsCountdownCancelled(true);
  };

  // Map theme variables to CSS module classes
  const themeClass = (() => {
    switch (theme) {
      case 'oled': return styles.themeOled;
      case 'sepia': return styles.themeSepia;
      case 'light': return styles.themeLight;
      default: return styles.themeDark;
    }
  })();

  const widthClass = (() => {
    switch (width) {
      case 'narrow': return styles.widthNarrow;
      case 'medium': return styles.widthMedium;
      case 'wide': return styles.widthWide;
      default: return styles.widthFull;
    }
  })();

  const renderChapterEndCard = () => {
    return (
      <div className={styles.chapterEndCard}>
        <div className={styles.endCardBackgroundGlow} />
        <div className={styles.endCardHeader}>
          <div className={styles.endCardIconWrapper}>
            <BookOpen className={styles.endCardIcon} size={28} />
          </div>
          <h3 className={styles.endCardTitle}>Bölüm {currentChapter.chapterNumber} Tamamlandı!</h3>
          <p className={styles.endCardSubTitle}>{currentChapter.title}</p>
        </div>

        {nextChapter ? (
          <div className={styles.endCardTransitionZone}>
            {autoNext && countdown !== null && !isCountdownCancelled ? (
              <div className={styles.endCardCountdown}>
                <div className={styles.endCardSpinnerContainer}>
                  <svg className={styles.countdownSvg} viewBox="0 0 36 36">
                    <path
                      className={styles.countdownSvgBg}
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className={styles.countdownSvgFg}
                      strokeDasharray={`${(countdown / 3) * 100}, 100`}
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                  <div className={styles.endCardCountdownNum}>{countdown}</div>
                </div>
                <div className={styles.endCardText}>
                  <strong>Sonraki Bölüm Yükleniyor...</strong>
                  <span>Bölüm {nextChapter.chapterNumber} • {nextChapter.title}</span>
                </div>
                <div className={styles.endCardActions}>
                  <button 
                    className={styles.endCardBtnPrimary} 
                    onClick={triggerTransitionNow}
                  >
                    Hemen Geç
                  </button>
                  <button 
                    className={styles.endCardBtnSecondary} 
                    onClick={cancelAutoNextCountdown}
                  >
                    İptal Et
                  </button>
                </div>
              </div>
            ) : (
              <div className={styles.endCardManual}>
                <div className={styles.endCardText}>
                  <strong>Sıradaki Bölüm Hazır!</strong>
                  <span>Bölüm {nextChapter.chapterNumber} • {nextChapter.title}</span>
                </div>
                <button 
                  className={styles.endCardBtnBig}
                  onClick={triggerTransitionNow}
                >
                  Sonraki Bölüme Geç
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className={styles.endCardSeriesEnd}>
            <div className={styles.endCardText} style={{ marginBottom: '16px' }}>
              <strong>Tebrikler! 🎉</strong>
              <span>Bu serinin yayınlanmış tüm bölümlerini okudunuz. Yeni bölümler eklendiğinde haberdar olmak için seriyi takip etmeyi unutmayın!</span>
            </div>
            <Link href={`/manga/${manga.slug}`} className={styles.endCardBtnBig} style={{ textDecoration: 'none', display: 'inline-flex', justifyContent: 'center', alignItems: 'center' }}>
              Manga Detayına Dön
            </Link>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={`${styles.readerContainer} ${themeClass}`}>
      {/* Top Bar Header navigation */}
      <header className={`${styles.topBar} ${!showToolbar ? styles.topBarHidden : ''}`}>
        <div className={styles.leftSection}>
          <Link href={`/manga/${manga.slug}`} className={styles.backBtn} title="Detaylara Dön">
            <ArrowLeft size={18} />
          </Link>
          <div className={styles.titleWrapper}>
            <Link href={`/manga/${manga.slug}`} className={styles.mangaTitleLink} title={`${manga.title} Detay Sayfasına Git`}>
              <span className={styles.mangaTitle}>{manga.title}</span>
            </Link>
            <span className={styles.chapterTitle}>Bölüm {currentChapter.chapterNumber}: {currentChapter.title}</span>
          </div>
        </div>

        {/* Center Chapter Select controls */}
        <div className={styles.navSection}>
          <button
            className={styles.navBtn}
            onClick={() => prevChapter && handleChapterSelect(prevChapter.slug)}
            disabled={!prevChapter}
            title="Önceki Bölüm"
          >
            <ChevronLeft size={20} />
          </button>

          <select
            className={styles.selectBox}
            value={currentChapter.slug}
            onChange={(e) => handleChapterSelect(e.target.value)}
          >
            {sortedChapters.map((ch) => (
              <option key={ch.id} value={ch.slug}>
                Bölüm {ch.chapterNumber}: {ch.title.substring(0, 20)}...
              </option>
            ))}
          </select>

          <button
            className={styles.navBtn}
            onClick={() => nextChapter && handleChapterSelect(nextChapter.slug)}
            disabled={!nextChapter}
            title="Sonraki Bölüm"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        <div style={{ width: '40px' }} /> {/* Spacing helper */}
      </header>

      {/* Floating progress bar */}
      <div className={`${styles.progressContainer} ${!showToolbar ? styles.progressContainerTop : ''}`}>
        <div className={styles.progressBar} style={{ width: `${scrollProgress}%` }} />
      </div>

      {/* Immersive Reading Zone */}
      <main className={`${styles.readingArea} ${widthClass}`}>
        {layout === 'scroll' ? (
          /* LONG STRIP (WEBTOON) VIEW */
          <div className={styles.scrollLayout}>
            {currentChapter.pages.map((page, idx) => (
              <div key={idx} className={styles.imageItem}>
                {!loadedImages[idx] && !imageErrors[idx] && (
                  <div className={styles.skeleton}>
                    <div className={styles.spinner} />
                    <span>Sayfa {idx + 1} Yükleniyor...</span>
                  </div>
                )}
                
                {imageErrors[idx] ? (
                  <div className={styles.skeleton} style={{ cursor: 'pointer' }} onClick={() => retryImageLoad(idx)}>
                    <RefreshCcw size={24} />
                    <span>Yüklenemedi, tekrar denemek için tıklayın.</span>
                  </div>
                ) : (
                  <img
                    src={page}
                    alt={`Sayfa ${idx + 1}`}
                    className={styles.mangaImage}
                    onLoad={() => handleImageLoad(idx)}
                    onError={() => handleImageError(idx)}
                    loading="lazy"
                  />
                )}
              </div>
            ))}
            {/* Inline Chapter End Card */}
            {renderChapterEndCard()}
          </div>
        ) : (
          /* SINGLE PAGE SLIDESHOW VIEW */
          <div className={styles.pageLayout}>
            <div className={styles.pageNavigationWrapper}>
              {/* Click triggers on left & right overlays */}
              <div 
                className={styles.pageClickLeft} 
                onClick={readingDirection === 'rtl' ? handlePageNext : handlePagePrev} 
                title={readingDirection === 'rtl' ? "Sonraki Sayfa" : "Önceki Sayfa"} 
              />
              <div 
                className={styles.pageClickRight} 
                onClick={readingDirection === 'rtl' ? handlePagePrev : handlePageNext} 
                title={readingDirection === 'rtl' ? "Önceki Sayfa" : "Sonraki Sayfa"} 
              />

              {currentPageIdx === currentChapter.pages.length ? (
                renderChapterEndCard()
              ) : (
                <div className={styles.imageItem} style={{ minHeight: '600px' }}>
                  {!loadedImages[currentPageIdx] && !imageErrors[currentPageIdx] && (
                    <div className={styles.skeleton}>
                      <div className={styles.spinner} />
                      <span>Sayfa {currentPageIdx + 1} Yükleniyor...</span>
                    </div>
                  )}

                  {imageErrors[currentPageIdx] ? (
                    <div className={styles.skeleton} style={{ cursor: 'pointer' }} onClick={() => retryImageLoad(currentPageIdx)}>
                      <RefreshCcw size={24} />
                      <span>Tekrar Deneyin</span>
                    </div>
                  ) : (
                    <img
                      src={currentChapter.pages[currentPageIdx]}
                      alt={`Sayfa ${currentPageIdx + 1}`}
                      className={styles.mangaImage}
                      onLoad={() => handleImageLoad(currentPageIdx)}
                      onError={() => handleImageError(currentPageIdx)}
                    />
                  )}
                </div>
              )}
            </div>

            {/* Premium Progress Scrubber Slider */}
            <div className={styles.scrubberContainer}>
              <span className={styles.scrubberLabel}>
                {currentPageIdx === currentChapter.pages.length ? 'Bölüm Sonu' : `Sayfa ${currentPageIdx + 1} / ${currentChapter.pages.length}`}
              </span>
              <input
                type="range"
                min="0"
                max={nextChapter ? currentChapter.pages.length : currentChapter.pages.length - 1}
                value={currentPageIdx}
                onChange={(e) => {
                  setCurrentPageIdx(parseInt(e.target.value));
                  window.scrollTo(0, 0);
                }}
                className={styles.scrubberSlider}
                dir={readingDirection === 'rtl' ? 'rtl' : 'ltr'}
              />
            </div>
          </div>
        )}
        {/* Next Chapter Navigation Panel */}
        <div className={styles.bottomNavCard}>
          {nextChapter ? (
            <Link 
              href={`/manga/${manga.slug}/${nextChapter.slug}`} 
              className={styles.nextChapterBtn}
            >
              <span>Sonraki Bölüm: Bölüm {nextChapter.chapterNumber}</span>
              <ChevronRight size={18} />
            </Link>
          ) : (
            <Link 
              href={`/manga/${manga.slug}`} 
              className={styles.mangaEndBtn}
            >
              <span>Tüm Bölümler Okundu! Detay Sayfasına Dön</span>
            </Link>
          )}
        </div>

        <AdBanner slot="manga-reader-bottom" format="horizontal" />

        {/* Okuma Kontrol Paneli */}
        <div className={styles.bottomControlPanel}>
          <h3 className={styles.controlPanelTitle}>Okuma Kontrolleri</h3>
          <div className={styles.controlButtonsGrid}>
            <button
              className={styles.controlBtn}
              onClick={() => prevChapter && handleChapterSelect(prevChapter.slug)}
              disabled={!prevChapter}
              title="Önceki Bölüm"
            >
              <ChevronLeft size={16} />
              <span>Önceki</span>
            </button>

            <select
              className={styles.controlSelect}
              value={currentChapter.slug}
              onChange={(e) => handleChapterSelect(e.target.value)}
            >
              {sortedChapters.map((ch) => (
                <option key={ch.id} value={ch.slug}>
                  Bölüm {ch.chapterNumber}: {ch.title}
                </option>
              ))}
            </select>

            <Link 
              href={`/manga/${manga.slug}`}
              className={styles.controlLinkBtn}
              title="Manga Detay Sayfası"
            >
              Manga Detay
            </Link>

            <button
              className={styles.controlBtn}
              onClick={() => nextChapter && handleChapterSelect(nextChapter.slug)}
              disabled={!nextChapter}
              title="Sonraki Bölüm"
            >
              <span>Sonraki</span>
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Interactive Comment Activation Panel */}
        <div className={styles.commentToggleCard}>
          <button 
            className={styles.commentToggleBtn}
            onClick={handleToggleComments}
          >
            <MessageSquare size={16} />
            <span>Yorumları Göster / Yaz</span>
          </button>
        </div>
      </main>

      {/* Floating Minimal Chapter Control Dock */}
      <div className={`${styles.floatingDock} ${!showToolbar ? styles.floatingDockHidden : ''}`}>
        <button
          className={styles.dockBtn}
          onClick={() => prevChapter && handleChapterSelect(prevChapter.slug)}
          disabled={!prevChapter}
          title="Önceki Bölüm"
        >
          <ChevronLeft size={16} />
        </button>

        <select
          className={styles.dockSelect}
          value={currentChapter.slug}
          onChange={(e) => handleChapterSelect(e.target.value)}
        >
          {sortedChapters.map((ch) => (
            <option key={ch.id} value={ch.slug}>
              Bölüm {ch.chapterNumber}
            </option>
          ))}
        </select>

        <button
          className={styles.dockBtn}
          onClick={() => nextChapter && handleChapterSelect(nextChapter.slug)}
          disabled={!nextChapter}
          title="Sonraki Bölüm"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Floating configurations gear panel */}
      <ReaderSettings
        layout={layout}
        setLayout={setLayout}
        width={width}
        setWidth={setWidth}
        theme={theme}
        setTheme={setTheme}
        autoNext={autoNext}
        setAutoNext={handleAutoNextChange}
        readingDirection={readingDirection}
        setReadingDirection={setReadingDirection}
      />

      {/* Invisible Background Preloading Elements for Performance */}
      {layout === 'page' && currentPageIdx < currentChapter.pages.length - 1 && (
        <div style={{ display: 'none' }} aria-hidden="true">
          <img src={currentChapter.pages[currentPageIdx + 1]} alt="preload" />
          {currentPageIdx < currentChapter.pages.length - 2 && (
            <img src={currentChapter.pages[currentPageIdx + 2]} alt="preload" />
          )}
        </div>
      )}

      {/* Preload first page of next chapter when reading near the end */}
      {nextChapter && nextChapter.pages && (
        (() => {
          try {
            const parsedPages = JSON.parse(nextChapter.pages) as string[];
            if (parsedPages && parsedPages.length > 0) {
              const isNearEnd = layout === 'scroll'
                ? scrollProgress > 80
                : currentPageIdx >= currentChapter.pages.length - 2;
              
              if (isNearEnd) {
                return (
                  <div style={{ display: 'none' }} aria-hidden="true">
                    <img src={parsedPages[0]} alt="preload-next-chapter" />
                  </div>
                );
              }
            }
          } catch (e) {
            // Safe ignore JSON parsing on empty/malformed
          }
          return null;
        })()
      )}

      {/* Seamless Transition Overlay */}
      {isTransitioning && (
        <div className={styles.transitionOverlay}>
          <div className={styles.transitionSpinnerContainer}>
            <div className={styles.transitionSpinner} />
            <div className={styles.transitionGlow} />
          </div>
          <h3 className={styles.transitionText}>Sonraki Bölüm Yükleniyor</h3>
          {nextChapter && (
            <p className={styles.transitionSubText}>
              Bölüm {nextChapter.chapterNumber} • {nextChapter.title}
            </p>
          )}
        </div>
      )}

      {/* Floating Slate-Glow Navigation Controls Dock */}
      <div className={styles.verticalDock}>
        {showBackToTop && (
          <button
            className={styles.verticalDockBtn}
            onClick={handleScrollToTop}
            title="En Üste Git"
            aria-label="En Üste Git"
          >
            <ArrowUp size={16} />
            <span className={styles.verticalDockTooltip}>En Üste Git</span>
          </button>
        )}

        <button
          className={`${styles.verticalDockBtn} ${showComments ? styles.verticalDockBtnActive : ''}`}
          onClick={handleToggleComments}
          title={showComments ? "Yorumları Gizle" : "Yorumları Göster"}
          aria-label="Yorumları Aç/Kapa"
        >
          <MessageSquare size={16} />
          <span className={styles.verticalDockTooltip}>{showComments ? "Yorumları Gizle" : "Yorumları Göster"}</span>
        </button>
      </div>

      {/* Premium Glassmorphic Comments Drawer Panel */}
      {showComments && (
        <>
          <div 
            className={styles.drawerBackdrop} 
            onClick={handleToggleComments}
            aria-hidden="true"
          />
          <div className={styles.drawerPanel}>
            <div className={styles.drawerHeader}>
              <div className={styles.drawerTitleWrapper}>
                <span className={styles.drawerTitle}>Bölüm Yorumları</span>
                <span className={styles.drawerSubtitle}>{manga.title} • Bölüm {currentChapter.chapterNumber}</span>
              </div>
              <button 
                className={styles.drawerCloseBtn} 
                onClick={handleToggleComments}
                aria-label="Kapat"
              >
                <X size={18} />
              </button>
            </div>
            
            <div className={styles.drawerBody}>
              <CommentSection 
                mangaId={manga.id} 
                chapterId={currentChapter.id} 
                chapterTitle={`Bölüm ${currentChapter.chapterNumber}`}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

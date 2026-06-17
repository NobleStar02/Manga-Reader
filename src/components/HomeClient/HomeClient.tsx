'use client';

import React, { useState, useEffect, useMemo } from 'react';
import FeaturedSlider from '../FeaturedSlider/FeaturedSlider';
import MangaCard from '../MangaCard/MangaCard';
import { Eye, Star, Volume2, Clock, LogIn, ChevronRight, BookOpen } from 'lucide-react';
import Link from 'next/link';
import AdBanner from '../AdBanner/AdBanner';
import styles from './HomeClient.module.css';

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

interface Announcement {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}

interface HistoryItem {
  id: string;
  mangaId: string;
  chapterSlug: string;
  manga: {
    id: string;
    title: string;
    slug: string;
    coverUrl: string;
  };
}

interface HomeClientProps {
  mangas: Manga[];
}

export default function HomeClient({ mangas }: HomeClientProps) {
  const [selectedTag, setSelectedTag] = useState('Hepsi');
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  // Reading history and login states
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Fetch session & history
  useEffect(() => {
    const checkSessionAndHistory = async () => {
      setHistoryLoading(true);
      try {
        const meRes = await fetch('/api/auth/me');
        const meData = await meRes.json();
        if (meData.user) {
          setIsLoggedIn(true);
          const historyRes = await fetch('/api/profile/history');
          const historyData = await historyRes.json();
          if (historyRes.ok && Array.isArray(historyData.history)) {
            setHistory(historyData.history.slice(0, 3)); // show top 3 recent
          }
        } else {
          setIsLoggedIn(false);
          setHistory([]);
        }
      } catch (err) {
        console.error('Failed to load session/history in home client:', err);
      } finally {
        setHistoryLoading(false);
      }
    };

    checkSessionAndHistory();

    window.addEventListener('auth-change', checkSessionAndHistory);
    return () => window.removeEventListener('auth-change', checkSessionAndHistory);
  }, []);

  // Fetch active announcements
  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        const res = await fetch('/api/announcements');
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.announcements)) {
            setAnnouncements(data.announcements);
          }
        }
      } catch (err) {
        console.error('Fetch announcements error:', err);
      }
    };
    fetchAnnouncements();
  }, []);

  // Extract all unique tags and count series per tag
  const { allTags, tagCounts } = useMemo(() => {
    const counts: Record<string, number> = { 'Hepsi': mangas.length };
    const tagsSet = new Set<string>();
    
    mangas.forEach((manga) => {
      manga.tags.split(',').forEach((t) => {
        const cleaned = t.trim();
        if (cleaned) {
          tagsSet.add(cleaned);
          counts[cleaned] = (counts[cleaned] || 0) + 1;
        }
      });
    });
    
    return {
      allTags: ['Hepsi', ...Array.from(tagsSet)],
      tagCounts: counts
    };
  }, [mangas]);

  // Filtered list based on selected tab
  const filteredMangas = useMemo(() => {
    if (selectedTag === 'Hepsi') return mangas;
    return mangas.filter((manga) => 
      manga.tags.split(',').map((t) => t.trim()).includes(selectedTag)
    );
  }, [mangas, selectedTag]);

  // Popular mangas sorted by views (tıklama) / rating
  const popularMangas = useMemo(() => {
    return [...mangas].sort((a, b) => b.views - a.views).slice(0, 6);
  }, [mangas]);

  return (
    <div className="page-container">
      <div className={styles.container}>
        {/* Hero Section Grid: Featured Slider + Reading History */}
        <div className={styles.heroSection}>
          <div className={styles.heroSlider}>
            <FeaturedSlider slides={mangas.slice(0, 3)} />
          </div>

          <div className={styles.heroHistory}>
            <div className={styles.historyTitleRow}>
              <div className={styles.historyTitleIcon}>
                <Clock size={20} />
              </div>
              <span className={styles.historyTitleText}>Okuma Geçmişim</span>
            </div>

            {historyLoading ? (
              <div className={styles.historyEmptyState}>
                <span>Yükleniyor...</span>
              </div>
            ) : !isLoggedIn ? (
              <div className={styles.historyWarning}>
                <Clock size={40} className={styles.warningIcon} />
                <p className={styles.warningText}>
                  Okuduğunuz serileri kaydetmek ve kaldığınız yerden devam etmek için lütfen giriş yapın.
                </p>
                <button
                  className={styles.warningBtn}
                  onClick={() => window.dispatchEvent(new CustomEvent('open-auth', { detail: { tab: 'login' } }))}
                >
                  <LogIn size={14} />
                  <span>Giriş Yap</span>
                </button>
              </div>
            ) : history.length > 0 ? (
              <div className={styles.historyList}>
                {history.map((item) => (
                  <Link
                    key={item.id}
                    href={`/manga/${item.manga.slug}/${item.chapterSlug}`}
                    className={styles.historyRow}
                    title="Okumaya Devam Et"
                  >
                    <div className={styles.historyThumbWrapper}>
                      <img src={item.manga.coverUrl} alt={item.manga.title} className={styles.historyThumb} />
                    </div>
                    
                    <div className={styles.historyDetails}>
                      <h4 className={styles.historyMangaTitle} title={item.manga.title}>
                        {item.manga.title}
                      </h4>
                      <span className={styles.historyMangaMeta}>
                        Son: <strong>Bölüm {item.chapterSlug.replace(`${item.manga.slug}-bolum-`, '').replace('bolum-', '')}</strong>
                      </span>
                    </div>

                    <div className={styles.historyArrowBtn}>
                      <ChevronRight size={16} />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className={styles.historyEmptyState}>
                <BookOpen size={32} style={{ opacity: 0.3 }} />
                <span className={styles.historyEmptyText}>Okuma geçmişiniz boş</span>
                <span className={styles.historyEmptySubtext}>Hemen okumaya başlayın!</span>
              </div>
            )}
          </div>
        </div>

        <AdBanner slot="home-top-horizontal" format="horizontal" />

        {/* Dynamic Bulletin Announcements Board */}
        {announcements.length > 0 && (
          <div className={styles.announcementsBoard}>
            <div className={styles.announcementsHeader}>
              <div className={styles.announcementGlowIcon}>
                <Volume2 size={18} />
              </div>
              <h3 className={styles.announcementsTitle}>Sistem Duyuruları</h3>
            </div>
            
            <div className={styles.announcementsTrack}>
              {announcements.map((ann) => (
                <div key={ann.id} className={styles.announcementItem}>
                  <div className={styles.announcementContentRow}>
                    <span className={styles.announcementDate}>
                      {new Date(ann.createdAt).toLocaleDateString('tr-TR')}
                    </span>
                    <h4 className={styles.announcementTitleText}>{ann.title}</h4>
                  </div>
                  <p className={styles.announcementBodyText}>{ann.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Two-Column Responsive Grid Dashboard */}
        <div className={styles.dashboardGrid}>
          {/* Main Left Column: Recent Updates */}
          <main className={styles.mainContent}>
            <div className={styles.mainHeader}>
              <h2 className={styles.sectionTitle}>Son Güncellemeler</h2>
              
              {/* Swipe scrollable capsule tags track */}
              <div className={styles.tabsTrack}>
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    className={`${styles.tagCapsule} ${selectedTag === tag ? styles.activeTagCapsule : ''}`}
                    onClick={() => setSelectedTag(tag)}
                  >
                    <span className={styles.tagName}>{tag}</span>
                    <span className={styles.tagCount}>{tagCounts[tag]}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Catalog Grid */}
            <div className={styles.mangaGrid}>
              {filteredMangas.map((manga) => (
                <MangaCard key={manga.id} {...manga} />
              ))}
            </div>

            {filteredMangas.length === 0 && (
              <div className={styles.emptyState}>
                Bu türde henüz kayıtlı manga serisi bulunmuyor.
              </div>
            )}
          </main>

          {/* Right Column: Sidebar Rankings */}
          <aside className={styles.sidebarColumn}>
            <div className={styles.sidebarHeader}>
              <h2 className={styles.sectionTitle}>Popüler Seriler</h2>
            </div>
            
            <div className={styles.rankingList}>
              {popularMangas.map((manga, idx) => (
                <Link key={manga.id} href={`/manga/${manga.slug}`} className={styles.rankingRow}>
                  <div className={`${styles.rankBadge} ${
                    idx === 0 ? styles.rankGold : idx === 1 ? styles.rankSilver : idx === 2 ? styles.rankBronze : ''
                  }`}>
                    #{idx + 1}
                  </div>
                  
                  <div className={styles.rankingThumbWrapper}>
                    <img src={manga.coverUrl} alt={manga.title} className={styles.rankingThumb} />
                  </div>
                  
                  <div className={styles.rankingDetails}>
                    <h4 className={styles.rankingTitle} title={manga.title}>
                      {manga.title}
                    </h4>
                    
                    <div className={styles.rankingStats}>
                      <span className={styles.statItem}>
                        <Eye size={12} />
                        <span>{manga.views.toLocaleString()} okuma</span>
                      </span>
                      
                      <span className={styles.statItemGold}>
                        <Star size={12} fill="currentColor" />
                        <span>{manga.rating.toFixed(1)}</span>
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            <AdBanner slot="home-sidebar-rectangle" format="rectangle" style={{ marginTop: '24px' }} />
          </aside>
        </div>
      </div>
    </div>
  );
}

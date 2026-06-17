/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import React, { useState, useEffect } from 'react';
import { Bookmark, Compass, Search, Trash2, Library, LogIn, Clock, BookOpen } from 'lucide-react';
import MangaCard from '@/components/MangaCard/MangaCard';
import styles from './page.module.css';
import { useRouter } from 'next/navigation';

interface MangaBookmark {
  id: string;
  title: string;
  alternativeTitle: string;
  slug: string;
  coverUrl: string;
  rating: number;
  status: string;
  author: string;
  tags: string;
  views: number;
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

export default function LibraryPage() {
  const router = useRouter();
  const [bookmarks, setBookmarks] = useState<MangaBookmark[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Ongoing' | 'Completed'>('all');
  
  // Tab Switcher and Reading History states
  const [activeTab, setActiveTab] = useState<'bookmarks' | 'history'>('bookmarks');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const fetchLibrary = async () => {
    setLoading(true);
    try {
      // Check login status first
      const meRes = await fetch('/api/auth/me');
      const meData = await meRes.json();
      
      let fetchUrl = '/api/profile/library';
      
      if (meData.user) {
        setIsLoggedIn(true);
      } else {
        setIsLoggedIn(false);
        // Load local bookmarks from localStorage if guest
        const local = JSON.parse(localStorage.getItem('manga_bookmarks') || '[]');
        if (local.length > 0) {
          fetchUrl += `?ids=${local.join(',')}`;
        } else {
          setBookmarks([]);
          setLoading(false);
          return;
        }
      }

      const res = await fetch(fetchUrl);
      const data = await res.json();
      if (res.ok && Array.isArray(data.bookmarks)) {
        setBookmarks(data.bookmarks);
      }
    } catch (err) {
      console.error('Failed to fetch library bookmarks:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch('/api/profile/history');
      const data = await res.json();
      if (res.ok && Array.isArray(data.history)) {
        setHistory(data.history);
      }
    } catch (e) {
      console.error('History fetch error:', e);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleDeleteHistoryItem = async (e: React.MouseEvent, mangaId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm('Bu mangayı okuma geçmişinizden silmek istediğinize emin misiniz?')) return;

    try {
      const res = await fetch(`/api/profile/history?mangaId=${mangaId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setHistory(history.filter((item) => item.mangaId !== mangaId));
      }
    } catch (err) {
      console.error('Failed to delete history item:', err);
    }
  };
 
  useEffect(() => {
    fetchLibrary();
    fetchHistory();
    
    // Listen for auth changes
    const handleAuthChange = () => {
      fetchLibrary();
      fetchHistory();
    };
    window.addEventListener('auth-change', handleAuthChange);
    return () => window.removeEventListener('auth-change', handleAuthChange);
  }, []);

  const handleRemoveBookmark = async (e: React.MouseEvent, mangaId: string) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      // Remove from localStorage
      const local = JSON.parse(localStorage.getItem('manga_bookmarks') || '[]');
      const updatedLocal = local.filter((id: string) => id !== mangaId);
      localStorage.setItem('manga_bookmarks', JSON.stringify(updatedLocal));

      // Remove from database if logged in
      if (isLoggedIn) {
        await fetch(`/api/profile/library?mangaId=${mangaId}`, {
          method: 'DELETE',
        });
      }

      // Update state
      setBookmarks(bookmarks.filter((b) => b.id !== mangaId));
      window.dispatchEvent(new Event('auth-change'));
    } catch (err) {
      console.error('Failed to remove bookmark:', err);
    }
  };

  const handleTriggerLogin = () => {
    window.dispatchEvent(new CustomEvent('open-auth', { detail: { tab: 'login' } }));
  };

  // Filter bookmarks based on search and status
  const filteredBookmarks = bookmarks.filter((manga) => {
    const matchesSearch = 
      manga.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      manga.alternativeTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      manga.author.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || manga.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  return (
    <div className={styles.container}>
      <div className={styles.libraryHeader}>
        <div className={styles.titleSection}>
          <div className={styles.iconGlow}>
            <Library size={32} className={styles.libraryIcon} />
          </div>
          <div>
            <h1 className={styles.title}>Kütüphanem</h1>
            <p className={styles.subtitle}>Takip ettiğiniz, beğendiğiniz ve okuduğunuz mangalar</p>
          </div>
        </div>

        {!isLoggedIn && (
          <div className={styles.syncNotice}>
            <span>Kütüphanenizi tüm cihazlarda senkronize etmek için giriş yapın.</span>
            <button className={styles.loginBtn} onClick={handleTriggerLogin}>
              <LogIn size={16} />
              <span>Giriş Yap</span>
            </button>
          </div>
        )}
      </div>

      {/* Unified Tab Switcher Controls Toolbar */}
      <div className={styles.tabsContainer}>
        <button
          className={`${styles.tabBtn} ${activeTab === 'bookmarks' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('bookmarks')}
        >
          <Bookmark size={15} />
          <span>Takip Ettiklerim ({bookmarks.length})</span>
        </button>
        <button
          className={`${styles.tabBtn} ${activeTab === 'history' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <Clock size={15} />
          <span>Okuma Geçmişim ({history.length})</span>
        </button>
      </div>

      {activeTab === 'bookmarks' ? (
        <>
          {/* BOOKMARKS TAB VIEW */}
          {bookmarks.length > 0 && (
            <div className={styles.controls}>
              <div className={styles.searchBox}>
                <Search size={18} className={styles.searchIcon} />
                <input
                  type="text"
                  placeholder="Kütüphanende ara..."
                  className={styles.searchInput}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className={styles.filterGroup}>
                <button
                  className={`${styles.filterBtn} ${statusFilter === 'all' ? styles.activeFilter : ''}`}
                  onClick={() => setStatusFilter('all')}
                >
                  Tümü ({bookmarks.length})
                </button>
                <button
                  className={`${styles.filterBtn} ${statusFilter === 'Ongoing' ? styles.activeFilter : ''}`}
                  onClick={() => setStatusFilter('Ongoing')}
                >
                  Güncel
                </button>
                <button
                  className={`${styles.filterBtn} ${statusFilter === 'Completed' ? styles.activeFilter : ''}`}
                  onClick={() => setStatusFilter('Completed')}
                >
                  Tamamlananlar
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <div className={styles.loadingContainer}>
              <div className={styles.spinner} />
              <span>Takip ettikleriniz yükleniyor...</span>
            </div>
          ) : filteredBookmarks.length > 0 ? (
            <div className={styles.grid}>
              {filteredBookmarks.map((manga) => (
                <div key={manga.id} className={styles.cardWrapper}>
                  <MangaCard {...manga} />
                  
                  {/* Floating Delete button */}
                  <button
                    className={styles.deleteBtn}
                    onClick={(e) => handleRemoveBookmark(e, manga.id)}
                    title="Kütüphaneden Kaldır"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className={styles.emptyState}>
              <Compass size={64} className={styles.emptyIcon} />
              <h2>Kütüphaneniz Boş</h2>
              <p>
                {bookmarks.length > 0 
                  ? 'Aradığınız kriterlere uygun manga bulunamadı.' 
                  : 'Henüz takip ettiğiniz bir manga bulunmamaktadır. Keşfetmeye başlayın!'}
              </p>
              {bookmarks.length === 0 && (
                <button className={styles.discoverBtn} onClick={() => router.push('/')}>
                  Mangaları Keşfet
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          {/* HISTORY TAB VIEW */}
          {historyLoading ? (
            <div className={styles.loadingContainer}>
              <div className={styles.spinner} />
              <span>Okuma geçmişiniz yükleniyor...</span>
            </div>
          ) : !isLoggedIn ? (
            <div className={styles.emptyState}>
              <Clock size={64} className={styles.emptyIcon} />
              <h2>Giriş Yapılmadı</h2>
              <p>Okuma geçmişinizi kaydetmek ve senkronize etmek için lütfen giriş yapın.</p>
              <button className={styles.discoverBtn} onClick={handleTriggerLogin}>
                Giriş Yap
              </button>
            </div>
          ) : history.length > 0 ? (
            <div className={styles.historyGrid}>
              {history.map((item) => (
                <div key={item.id} className={styles.historyCard}>
                  <img 
                    src={item.manga.coverUrl} 
                    alt={item.manga.title} 
                    className={styles.historyCover} 
                  />
                  <div className={styles.historyInfo}>
                    <span className={styles.historyTitle}>{item.manga.title}</span>
                    <span className={styles.historyMeta}>
                      Son Okunan: <strong>Bölüm {item.chapterSlug.replace(`${item.manga.slug}-bolum-`, '').replace('bolum-', '')}</strong>
                    </span>
                    <div className={styles.historyActions}>
                      <button
                        className={styles.continueBtn}
                        onClick={() => router.push(`/manga/${item.manga.slug}/${item.chapterSlug}`)}
                      >
                        <BookOpen size={14} />
                        <span>Devam Et</span>
                      </button>
                      <button
                        className={styles.historyDeleteBtn}
                        onClick={(e) => handleDeleteHistoryItem(e, item.mangaId)}
                        title="Geçmişten Kaldır"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={styles.emptyState}>
              <Clock size={64} className={styles.emptyIcon} />
              <h2>Okuma Geçmişiniz Boş</h2>
              <p>Henüz okuduğunuz bir manga bulunmuyor. Hemen okumaya başlayın!</p>
              <button className={styles.discoverBtn} onClick={() => router.push('/')}>
                Mangaları Keşfet
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

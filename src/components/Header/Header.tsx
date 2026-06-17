/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Search, BookOpen, Star, User, LogOut, Settings, Shield, ChevronDown } from 'lucide-react';
import styles from './Header.module.css';
import AuthModal from '../AuthModal/AuthModal';

interface SearchResult {
  id: string;
  title: string;
  alternativeTitle: string;
  slug: string;
  coverUrl: string;
  rating: number;
  status: string;
}

interface UserSession {
  id: string;
  username: string;
  email: string;
  bio: string;
  avatar: string;
  role: string;
}

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  
  // Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Authentication states
  const [user, setUser] = useState<UserSession | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [initialTab, setInitialTab] = useState<'login' | 'register'>('login');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Fetch active user session
  const fetchSession = async () => {
    try {
      const response = await fetch('/api/auth/me');
      const data = await response.json();
      if (data.user) {
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch (e) {
      setUser(null);
    }
  };

  // Check session on mount and listen to global auth changes
  useEffect(() => {
    fetchSession();
    
    const handleAuthChange = () => {
      fetchSession();
    };

    window.addEventListener('auth-change', handleAuthChange);
    return () => {
      window.removeEventListener('auth-change', handleAuthChange);
    };
  }, []);

  // Close dropdowns on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      // Search dropdown click outside
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsSearchOpen(false);
      }
      // Profile menu click outside
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced API Search call
  useEffect(() => {
    if (!searchQuery.trim()) {
      const fetchTrending = async () => {
        setSearchLoading(true);
        try {
          const response = await fetch('/api/search');
          const data = await response.json();
          if (Array.isArray(data)) {
            setResults(data.slice(0, 3)); // show top 3 trend
          }
        } catch (err) {
          console.error('Error fetching trending search results:', err);
        } finally {
          setSearchLoading(false);
        }
      };
      fetchTrending();
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`);
        const data = await response.json();
        if (Array.isArray(data)) {
          setResults(data);
        }
      } catch (err) {
        console.error('Error fetching search results:', err);
      } finally {
        setSearchLoading(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const handleLogout = async () => {
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (response.ok) {
        setUser(null);
        setProfileMenuOpen(false);
        window.dispatchEvent(new Event('auth-change'));
        router.push('/');
        router.refresh();
      }
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const getAvatarStyle = (avatarName: string) => {
    switch (avatarName) {
      case 'gradient-1': return { background: 'linear-gradient(135deg, #FF6B6B 0%, #FF8E53 100%)' };
      case 'gradient-2': return { background: 'linear-gradient(135deg, #a78bfa 0%, #ff2e93 100%)' };
      case 'gradient-3': return { background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)' };
      case 'gradient-4': return { background: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)' };
      case 'gradient-5': return { background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)' };
      case 'gradient-6': return { background: 'linear-gradient(135deg, #EC4899 0%, #8B5CF6 100%)' };
      default: return { background: 'linear-gradient(135deg, #a78bfa 0%, #ff2e93 100%)' };
    }
  };

  const openAuth = (tab: 'login' | 'register') => {
    setInitialTab(tab);
    setAuthModalOpen(true);
  };

  // Hide main header on immersive manga reader page (/manga/[slug]/[chapter])
  const isReaderPage = /^\/manga\/[^/]+\/[^/]+$/.test(pathname);
  if (isReaderPage) {
    return null;
  }

  return (
    <>
      <header className={styles.header}>
        <div className={styles.navContainer}>
          {/* Logo */}
          <Link href="/" className={styles.logo}>
            <BookOpen size={28} style={{ stroke: 'url(#logo-grad)' }} />
            <span>MangaRead</span>
            <div className={styles.logoGlow} />
            <svg width="0" height="0" style={{ position: 'absolute' }}>
              <linearGradient id="logo-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#a78bfa" />
                <stop offset="100%" stopColor="#ff2e93" />
              </linearGradient>
            </svg>
          </Link>

          {/* Navigation links */}
          <nav className={styles.navLinks}>
            <Link 
              href="/" 
              className={`${styles.navLink} ${pathname === '/' ? styles.activeLink : ''}`}
            >
              Ana Sayfa
            </Link>
            
            <Link 
              href="/library" 
              className={`${styles.navLink} ${pathname === '/library' ? styles.activeLink : ''}`}
            >
              Kütüphanem
            </Link>
            
            {user?.role === 'ADMIN' && (
              <Link 
                href="/admin" 
                className={`${styles.navLink} ${pathname.startsWith('/admin') ? styles.activeLink : ''}`}
              >
                Admin Paneli
              </Link>
            )}
          </nav>

          {/* Right Area (Search & User Section) */}
          <div className={styles.rightSection}>
            {/* Search Engine */}
            <div className={styles.searchWrapper} ref={dropdownRef}>
              <div className={styles.searchBox}>
                <Search size={18} className={styles.searchIcon} />
                <input
                  type="text"
                  className={styles.searchInput}
                  placeholder="Manga veya tür ara..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setIsSearchOpen(true)}
                />
              </div>

              {/* Search Dropdown */}
              {isSearchOpen && (
                <div className={styles.dropdown}>
                  {searchQuery.trim() === '' ? (
                    <div className={styles.suggestionsContainer}>
                      {/* Popular Genres */}
                      <div className={styles.suggestionSection}>
                        <h4 className={styles.suggestionTitle}>Popüler Türler</h4>
                        <div className={styles.genresGrid}>
                          {['Aksiyon', 'Macera', 'Dram', 'Fantastik', 'Komedi', 'Romantizm'].map((genre) => (
                            <button
                              key={genre}
                              className={styles.genreBadge}
                              onClick={() => {
                                setSearchQuery(genre);
                              }}
                            >
                              {genre}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Trending Mangas */}
                      <div className={styles.suggestionSection}>
                        <h4 className={styles.suggestionTitle}>Trend Mangalar</h4>
                        {results.length > 0 ? (
                          results.map((manga) => (
                            <Link
                              key={manga.id}
                              href={`/manga/${manga.slug}`}
                              className={styles.dropdownItem}
                              onClick={() => {
                                setIsSearchOpen(false);
                                setSearchQuery('');
                              }}
                            >
                              <img 
                                src={manga.coverUrl} 
                                alt={manga.title} 
                                className={styles.coverThumbnail} 
                              />
                              <div className={styles.itemInfo}>
                                <span className={styles.itemTitle}>{manga.title}</span>
                                <div className={styles.itemMeta}>
                                  <span className={styles.rating}>
                                    <Star size={12} fill="currentColor" />
                                    {manga.rating.toFixed(1)}
                                  </span>
                                  <span>•</span>
                                  <span>{manga.status === 'Ongoing' ? 'Güncel' : 'Tamamlandı'}</span>
                                </div>
                              </div>
                            </Link>
                          ))
                        ) : (
                          <div className={styles.noResults}>
                            {searchLoading ? 'Yükleniyor...' : 'Manga bulunamadı.'}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <>
                      {results.length > 0 ? (
                        results.map((manga) => (
                          <Link
                            key={manga.id}
                            href={`/manga/${manga.slug}`}
                            className={styles.dropdownItem}
                            onClick={() => {
                              setIsSearchOpen(false);
                              setSearchQuery('');
                            }}
                          >
                            <img 
                              src={manga.coverUrl} 
                              alt={manga.title} 
                              className={styles.coverThumbnail} 
                            />
                            <div className={styles.itemInfo}>
                              <span className={styles.itemTitle}>{manga.title}</span>
                              <div className={styles.itemMeta}>
                                <span className={styles.rating}>
                                  <Star size={12} fill="currentColor" />
                                  {manga.rating.toFixed(1)}
                                </span>
                                <span>•</span>
                                <span>{manga.status === 'Ongoing' ? 'Güncel' : 'Tamamlandı'}</span>
                              </div>
                            </div>
                          </Link>
                        ))
                      ) : (
                        <div className={styles.noResults}>
                          {searchLoading ? 'Aranıyor...' : 'Manga bulunamadı.'}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Auth Actions or User Profile dropdown */}
            <div className={styles.authSection}>
              {user ? (
                <div className={styles.profileWrapper} ref={profileMenuRef}>
                  <button 
                    className={styles.avatarBtn} 
                    onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                    aria-label="Profil Menüsü"
                  >
                    <div 
                      className={styles.avatar} 
                      style={getAvatarStyle(user.avatar)}
                    >
                      {user.username.substring(0, 2)}
                    </div>
                    <ChevronDown size={16} className={`${styles.chevron} ${profileMenuOpen ? styles.chevronRotated : ''}`} />
                  </button>

                  {profileMenuOpen && (
                    <div className={styles.profileDropdown}>
                      <div className={styles.userInfo}>
                        <span className={styles.username}>{user.username}</span>
                        <span className={styles.userRole}>
                          {user.role === 'ADMIN' ? 'Yönetici' : 'Okuyucu'}
                        </span>
                      </div>
                      
                      <Link 
                        href="/profile" 
                        className={styles.dropdownLink}
                        onClick={() => setProfileMenuOpen(false)}
                      >
                        <User size={16} />
                        <span>Profil Tercihleri</span>
                      </Link>

                      {user.role === 'ADMIN' && (
                        <Link 
                          href="/admin" 
                          className={styles.dropdownLink}
                          onClick={() => setProfileMenuOpen(false)}
                        >
                          <Shield size={16} />
                          <span>Admin Paneli</span>
                        </Link>
                      )}

                      <button 
                        className={`${styles.dropdownLink} ${styles.logoutLink}`} 
                        onClick={handleLogout}
                      >
                        <LogOut size={16} />
                        <span>Çıkış Yap</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className={styles.authButtons}>
                  <button 
                    className={styles.loginBtn}
                    onClick={() => openAuth('login')}
                  >
                    Giriş Yap
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Shared Auth Modal overlay */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialTab={initialTab}
      />
    </>
  );
}

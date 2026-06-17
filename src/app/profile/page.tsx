/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { User, Settings, Heart, Trash2, Save, BookOpen, Compass, Shield, LogOut } from 'lucide-react';
import styles from './page.module.css';

interface UserSession {
  id: string;
  username: string;
  email: string;
  bio: string;
  avatar: string;
  role: string;
  preferredLayout: string;
  preferredWidth: string;
  preferredTheme: string;
  autoNext: boolean;
  favoriteGenres: string;
  createdAt?: string;
}

interface HistoryItem {
  id: string;
  userId: string;
  mangaId: string;
  chapterSlug: string;
  updatedAt: string;
  manga: {
    id: string;
    title: string;
    slug: string;
    coverUrl: string;
    status: string;
    rating: number;
  };
}

const GENRE_OPTIONS = [
  'Aksiyon', 'Macera', 'Gizem', 'Dram', 'Komedi', 
  'Romantizm', 'Bilim Kurgu', 'Fantezi', 'Webtoon', 'Mistik'
];

const AVATAR_PRESETS = [
  'gradient-1', 'gradient-2', 'gradient-3', 
  'gradient-4', 'gradient-5', 'gradient-6'
];

export default function ProfilePage() {
  const router = useRouter();
  
  // States
  const [user, setUser] = useState<UserSession | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(true);
  
  // Profile settings states
  const [bio, setBio] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('gradient-1');
  const [preferredLayout, setPreferredLayout] = useState('scroll');
  const [preferredWidth, setPreferredWidth] = useState('medium');
  const [preferredTheme, setPreferredTheme] = useState('dark');
  const [autoNext, setAutoNext] = useState(true);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');
  const [saveError, setSaveError] = useState('');

  const fetchProfileData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/profile');
      const data = await res.json();
      if (res.ok && data.user) {
        const u = data.user;
        setUser(u);
        setBio(u.bio || '');
        setSelectedAvatar(u.avatar || 'gradient-1');
        setPreferredLayout(u.preferredLayout || 'scroll');
        setPreferredWidth(u.preferredWidth || 'medium');
        setPreferredTheme(u.preferredTheme || 'dark');
        setAutoNext(u.autoNext !== false);
        
        // Parse comma separated favorite genres
        if (u.favoriteGenres) {
          setSelectedGenres(u.favoriteGenres.split(',').filter(Boolean));
        } else {
          setSelectedGenres([]);
        }
      } else {
        setUser(null);
      }
    } catch (e) {
      setUser(null);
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

  useEffect(() => {
    fetchProfileData();
    fetchHistory();
  }, []);

  const handleGenreToggle = (genre: string) => {
    if (selectedGenres.includes(genre)) {
      setSelectedGenres(selectedGenres.filter((g) => g !== genre));
    } else {
      setSelectedGenres([...selectedGenres, genre]);
    }
  };

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveSuccess('');
    setSaveError('');

    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bio,
          avatar: selectedAvatar,
          preferredLayout,
          preferredWidth,
          preferredTheme,
          autoNext,
          favoriteGenres: selectedGenres.join(','),
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setSaveSuccess('Değişiklikler başarıyla kaydedildi!');
        setUser(data.user);
        // Dispatch global auth change to synchronize Header avatar
        window.dispatchEvent(new Event('auth-change'));
        
        setTimeout(() => {
          setSaveSuccess('');
        }, 3000);
      } else {
        setSaveError(data.error || 'Kaydetme sırasında bir hata oluştu.');
      }
    } catch (err) {
      setSaveError('Sunucu bağlantı hatası oluştu.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteHistoryItem = async (mangaId: string) => {
    if (!confirm('Bu mangayı okuma geçmişinizden silmek istediğinize emin misiniz?')) return;

    try {
      const res = await fetch(`/api/profile/history?mangaId=${mangaId}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        setHistory(history.filter((item) => item.mangaId !== mangaId));
      } else {
        const data = await res.json();
        alert(data.error || 'Geçmiş silinemedi.');
      }
    } catch (err) {
      alert('Ağ hatası oluştu.');
    }
  };

  const handleLogout = async () => {
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (res.ok) {
        window.dispatchEvent(new Event('auth-change'));
        router.push('/');
        router.refresh();
      }
    } catch (e) {
      console.error(e);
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

  const triggerLogin = () => {
    window.dispatchEvent(new CustomEvent('open-auth', { detail: { tab: 'login' } }));
  };

  return (
    <div className={styles.page}>

      <main className={styles.mainContainer}>
        {loading ? (
          <div className={styles.loadingContainer}>
            <div className={styles.spinner} />
            <span>Profil detayları yükleniyor...</span>
          </div>
        ) : !user ? (
          // Guest State Box
          <div className={styles.guestCard}>
            <User size={64} className={styles.guestIcon} />
            <h1 className={styles.guestTitle}>Okuyucu Profili</h1>
            <p className={styles.guestDesc}>
              Okuma alışkanlıklarınızı kaydetmek, favori manga listelerinizi oluşturmak, 
              ve kaldığınız yeri unutmamak için hemen üye olun veya giriş yapın!
            </p>
            <button className={styles.guestLoginBtn} onClick={triggerLogin}>
              Giriş Yap / Üye Ol
            </button>
          </div>
        ) : (
          // Authenticated State Dashboard
          <div className={styles.dashboard}>
            
            {/* Header Profile Info banner card */}
            <div className={styles.profileBanner}>
              <div className={styles.bannerInfo}>
                <div 
                  className={styles.bannerAvatar} 
                  style={getAvatarStyle(selectedAvatar)}
                >
                  {user.username.substring(0, 2)}
                </div>
                <div className={styles.bannerMeta}>
                  <h1 className={styles.bannerUsername}>{user.username}</h1>
                  <span className={styles.bannerEmail}>{user.email}</span>
                  <div className={styles.badgeRow}>
                    <span className={styles.roleBadge}>
                      {user.role === 'ADMIN' ? '👑 Yönetici' : '📖 Okuyucu'}
                    </span>
                    <span className={styles.dateBadge}>
                      📅 Üyelik: {new Date(user.createdAt || '').toLocaleDateString('tr-TR', { year: 'numeric', month: 'long' })}
                    </span>
                  </div>
                </div>
              </div>
              <button className={styles.logoutBtn} onClick={handleLogout}>
                <LogOut size={16} />
                <span>Çıkış Yap</span>
              </button>
            </div>

            <div className={styles.contentLayout}>
              {/* Left Column - Forms */}
              <form onSubmit={handleSaveChanges} className={styles.leftCol}>
                
                {/* 1. Profile customization */}
                <div className={styles.card}>
                  <div className={styles.cardHeader}>
                    <User size={18} className={styles.cardIcon} />
                    <h2 className={styles.cardTitle}>Profil Düzenle</h2>
                  </div>
                  
                  <div className={styles.inputGroup}>
                    <label className={styles.label}>Profil Resmi (Avatar)</label>
                    <div className={styles.avatarGrid}>
                      {AVATAR_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          className={`${styles.avatarOption} ${selectedAvatar === preset ? styles.avatarOptionSelected : ''}`}
                          style={getAvatarStyle(preset)}
                          onClick={() => setSelectedAvatar(preset)}
                        />
                      ))}
                    </div>
                  </div>

                  <div className={styles.inputGroup}>
                    <label className={styles.label}>Hakkımda (Bio)</label>
                    <textarea
                      placeholder="Kendinden bahset..."
                      className={styles.textarea}
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      maxLength={200}
                    />
                    <span className={styles.bioCounter}>{bio.length}/200</span>
                  </div>
                </div>

                {/* 2. Reading Habits */}
                <div className={styles.card}>
                  <div className={styles.cardHeader}>
                    <Settings size={18} className={styles.cardIcon} />
                    <h2 className={styles.cardTitle}>Okuma Tercihleri</h2>
                  </div>

                  <div className={styles.preferenceGrid}>
                    <div className={styles.inputGroup}>
                      <label className={styles.label}>Varsayılan Okuma Modu</label>
                      <select 
                        className={styles.select}
                        value={preferredLayout}
                        onChange={(e) => setPreferredLayout(e.target.value)}
                      >
                        <option value="scroll">Dikey (Webtoon Scroll)</option>
                        <option value="page">Sayfa Sayfa (Single Page)</option>
                      </select>
                    </div>

                    <div className={styles.inputGroup}>
                      <label className={styles.label}>Varsayılan Genişlik</label>
                      <select 
                        className={styles.select}
                        value={preferredWidth}
                        onChange={(e) => setPreferredWidth(e.target.value)}
                      >
                        <option value="narrow">Dar (600px)</option>
                        <option value="medium">Orta (800px)</option>
                        <option value="wide">Geniş (1000px)</option>
                        <option value="full">Tam Ekran (Full Screen)</option>
                      </select>
                    </div>

                    <div className={styles.inputGroup}>
                      <label className={styles.label}>Varsayılan Tema</label>
                      <select 
                        className={styles.select}
                        value={preferredTheme}
                        onChange={(e) => setPreferredTheme(e.target.value)}
                      >
                        <option value="dark">Koyu Tema</option>
                        <option value="oled">OLED Siyah</option>
                        <option value="sepia">Saman Rengi (Sepia)</option>
                        <option value="light">Açık Tema</option>
                      </select>
                    </div>

                    <div className={styles.toggleGroup}>
                      <div className={styles.toggleLabelCol}>
                        <span className={styles.toggleTitle}>Otomatik Geçiş</span>
                        <span className={styles.toggleDesc}>
                          Bölüm bittiğinde otomatik sonraki bölüme geç
                        </span>
                      </div>
                      <label className={styles.switch}>
                        <input
                          type="checkbox"
                          checked={autoNext}
                          onChange={(e) => setAutoNext(e.target.checked)}
                        />
                        <span className={styles.slider} />
                      </label>
                    </div>
                  </div>
                </div>

                {/* 3. Favorite Genres */}
                <div className={styles.card}>
                  <div className={styles.cardHeader}>
                    <Heart size={18} className={styles.cardIcon} />
                    <h2 className={styles.cardTitle}>İlgi Alanları & Türler</h2>
                  </div>
                  <p className={styles.genreDesc}>
                    Favori türlerinizi seçerek kütüphane deneyiminizi kişiselleştirin:
                  </p>
                  <div className={styles.genresContainer}>
                    {GENRE_OPTIONS.map((genre) => {
                      const isSelected = selectedGenres.includes(genre);
                      return (
                        <button
                          key={genre}
                          type="button"
                          className={`${styles.genreTag} ${isSelected ? styles.genreTagActive : ''}`}
                          onClick={() => handleGenreToggle(genre)}
                        >
                          {genre}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Save Messages */}
                {saveError && <div className={styles.errorBox}>{saveError}</div>}
                {saveSuccess && <div className={styles.successBox}>{saveSuccess}</div>}

                {/* Form Submit Save button */}
                <button type="submit" disabled={saving} className={styles.saveBtn}>
                  {saving ? (
                    <span className={styles.btnSpinner} />
                  ) : (
                    <>
                      <Save size={18} />
                      <span>Tercihleri Kaydet</span>
                    </>
                  )}
                </button>
              </form>

              {/* Right Column - Reading History */}
              <div className={styles.rightCol}>
                <div className={styles.card} style={{ height: '100%', minHeight: '350px' }}>
                  <div className={styles.cardHeader}>
                    <BookOpen size={18} className={styles.cardIcon} />
                    <h2 className={styles.cardTitle}>Okuma Geçmişi (Bookmark)</h2>
                  </div>

                  {historyLoading ? (
                    <div className={styles.historyLoading}>
                      <div className={styles.spinner} />
                      <span>Okuma geçmişi yükleniyor...</span>
                    </div>
                  ) : history.length > 0 ? (
                    <div className={styles.historyList}>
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
                              Son Okunan: <strong>Bölüm {item.chapterSlug.replace('bolum-', '')}</strong>
                            </span>
                            <div className={styles.historyActions}>
                              <button
                                className={styles.continueBtn}
                                onClick={() => router.push(`/manga/${item.manga.slug}/${item.chapterSlug}`)}
                              >
                                Okumaya Devam Et
                              </button>
                              <button
                                className={styles.historyDeleteBtn}
                                onClick={() => handleDeleteHistoryItem(item.mangaId)}
                                title="Geçmişten Kaldır"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className={styles.emptyHistory}>
                      <Compass size={48} className={styles.emptyHistoryIcon} />
                      <p>Kayıtlı bir okuma geçmişiniz bulunmamaktadır.</p>
                      <button 
                        className={styles.emptyDiscoverBtn}
                        onClick={() => router.push('/')}
                      >
                        Mangaları Keşfet
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { X, Mail, Lock, User, Eye, EyeOff } from 'lucide-react';
import styles from './AuthModal.module.css';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  initialTab?: 'login' | 'register';
}

export default function AuthModal({
  isOpen,
  onClose,
  onSuccess,
  initialTab = 'login',
}: AuthModalProps) {
  const [tab, setTab] = useState<'login' | 'register'>(initialTab);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    const endpoint = tab === 'login' ? '/api/auth/login' : '/api/auth/register';
    const payload = 
      tab === 'login' 
        ? { usernameOrEmail: username, password } 
        : { username, email, password };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Bir şeyler yanlış gitti.');
      }

      setSuccessMsg(tab === 'login' ? 'Başarıyla giriş yapıldı!' : 'Kayıt başarılı! Giriş yapılıyor...');
      
      // Try to sync bookmarks from localStorage
      try {
        const bookmarks = JSON.parse(localStorage.getItem('manga_bookmarks') || '[]');
        if (bookmarks.length > 0) {
          await fetch('/api/profile/library/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mangaIds: bookmarks }),
          });
        }
      } catch (syncErr) {
        console.error('Error syncing bookmarks on auth success:', syncErr);
      }

      // Dispatch authentication change event globally
      setTimeout(() => {
        window.dispatchEvent(new Event('auth-change'));
        if (onSuccess) {
          onSuccess();
        } else {
          window.location.reload();
        }
        onClose();
      }, 1000);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Bağlantı hatası oluştu.';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const switchTab = (newTab: 'login' | 'register') => {
    setTab(newTab);
    setError('');
    setSuccessMsg('');
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Glowing border effects */}
        <div className={styles.glow} />
        
        {/* Close Button */}
        <button className={styles.closeBtn} onClick={onClose} aria-label="Kapat">
          <X size={20} />
        </button>

        {/* Modal Header Tabs */}
        <div className={styles.tabs}>
          <button
            className={`${styles.tabBtn} ${tab === 'login' ? styles.activeTab : ''}`}
            onClick={() => switchTab('login')}
          >
            Giriş Yap
          </button>
          <button
            className={`${styles.tabBtn} ${tab === 'register' ? styles.activeTab : ''}`}
            onClick={() => switchTab('register')}
          >
            Kaydol
          </button>
        </div>

        {/* Status Messages */}
        {error && <div className={styles.errorBox}>{error}</div>}
        {successMsg && <div className={styles.successBox}>{successMsg}</div>}

        {/* Forms */}
        <form onSubmit={handleSubmit} className={styles.form}>
          {tab === 'register' ? (
            <>
              {/* Username Input for Registration */}
              <div className={styles.inputGroup}>
                <label className={styles.label}>Kullanıcı Adı</label>
                <div className={styles.inputWrapper}>
                  <User size={18} className={styles.inputIcon} />
                  <input
                    type="text"
                    required
                    placeholder="kullanici_adi"
                    className={styles.input}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
              </div>

              {/* Email Input for Registration */}
              <div className={styles.inputGroup}>
                <label className={styles.label}>E-Posta</label>
                <div className={styles.inputWrapper}>
                  <Mail size={18} className={styles.inputIcon} />
                  <input
                    type="email"
                    required
                    placeholder="ornek@eposta.com"
                    className={styles.input}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
            </>
          ) : (
            /* Username or Email Input for Login */
            <div className={styles.inputGroup}>
              <label className={styles.label}>Kullanıcı Adı veya E-Posta</label>
              <div className={styles.inputWrapper}>
                <User size={18} className={styles.inputIcon} />
                <input
                  type="text"
                  required
                  placeholder="Kullanıcı adı veya e-posta"
                  className={styles.input}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Password Input (Shared) */}
          <div className={styles.inputGroup}>
            <label className={styles.label}>Şifre</label>
            <div className={styles.inputWrapper}>
              <Lock size={18} className={styles.inputIcon} />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••"
                className={styles.input}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className={styles.passwordToggle}
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button type="submit" disabled={loading} className={styles.submitBtn}>
            {loading ? (
              <span className={styles.spinner} />
            ) : tab === 'login' ? (
              'Giriş Yap'
            ) : (
              'Kayıt Ol'
            )}
          </button>
        </form>

        {/* Tab switch helpers */}
        <div className={styles.footer}>
          {tab === 'login' ? (
            <p>
              Hesabınız yok mu?{' '}
              <button type="button" className={styles.linkBtn} onClick={() => switchTab('register')}>
                Hemen Kaydolun
              </button>
            </p>
          ) : (
            <p>
              Zaten üye misiniz?{' '}
              <button type="button" className={styles.linkBtn} onClick={() => switchTab('login')}>
                Giriş Yapın
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

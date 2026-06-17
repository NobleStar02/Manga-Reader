'use client';

import React, { useState } from 'react';
import { Settings, X } from 'lucide-react';
import styles from './ReaderSettings.module.css';

export type ReaderLayout = 'scroll' | 'page';
export type ReaderWidth = 'narrow' | 'medium' | 'wide' | 'full';
export type ReaderTheme = 'dark' | 'oled' | 'sepia' | 'light';
export type ReadingDirection = 'ltr' | 'rtl';

interface ReaderSettingsProps {
  layout: ReaderLayout;
  setLayout: (l: ReaderLayout) => void;
  width: ReaderWidth;
  setWidth: (w: ReaderWidth) => void;
  theme: ReaderTheme;
  setTheme: (t: ReaderTheme) => void;
  autoNext?: boolean;
  setAutoNext?: (a: boolean) => void;
  readingDirection?: ReadingDirection;
  setReadingDirection?: (d: ReadingDirection) => void;
}

export default function ReaderSettings({
  layout,
  setLayout,
  width,
  setWidth,
  theme,
  setTheme,
  autoNext = true,
  setAutoNext,
  readingDirection = 'ltr',
  setReadingDirection,
}: ReaderSettingsProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Backdrop overlay for closing and premium blur effect */}
      {isOpen && (
        <div className={styles.backdrop} onClick={() => setIsOpen(false)} />
      )}

      {/* Floating Toggle Action Button */}
      <button 
        className={`${styles.toggleBtn} ${isOpen ? styles.toggleBtnActive : ''}`} 
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Okuma Ayarları"
      >
        {isOpen ? <X size={22} /> : <Settings size={22} />}
      </button>

      {/* Floating Control settings overlay card */}
      <div className={`${styles.panel} ${isOpen ? styles.panelOpen : ''}`}>
        <div className={styles.header}>
          <span className={styles.title}>Okuma Ayarları</span>
          <button className={styles.closeBtn} onClick={() => setIsOpen(false)} aria-label="Kapat">
            <X size={16} />
          </button>
        </div>

        {/* 1. Layout Mode Selector */}
        <div className={styles.section}>
          <span className={styles.sectionLabel}>Okuma Modu</span>
          <div className={styles.optionsGrid}>
            <button
              className={`${styles.optionBtn} ${layout === 'scroll' ? styles.activeOption : ''}`}
              onClick={() => setLayout('scroll')}
            >
              Dikey (Webtoon)
            </button>
            <button
              className={`${styles.optionBtn} ${layout === 'page' ? styles.activeOption : ''}`}
              onClick={() => setLayout('page')}
            >
              Sayfa Sayfa
            </button>
          </div>
        </div>

        {/* Okuma Yönü Selector (Visible only in single page mode) */}
        {layout === 'page' && setReadingDirection && readingDirection && (
          <div className={styles.section}>
            <span className={styles.sectionLabel}>Okuma Yönü</span>
            <div className={styles.optionsGrid}>
              <button
                className={`${styles.optionBtn} ${readingDirection === 'ltr' ? styles.activeOption : ''}`}
                onClick={() => setReadingDirection('ltr')}
              >
                Soldan Sağa (LTR)
              </button>
              <button
                className={`${styles.optionBtn} ${readingDirection === 'rtl' ? styles.activeOption : ''}`}
                onClick={() => setReadingDirection('rtl')}
              >
                Sağdan Sola (RTL)
              </button>
            </div>
          </div>
        )}

        {/* 2. Container Width Selector */}
        <div className={styles.section}>
          <span className={styles.sectionLabel}>Genişlik</span>
          <div className={styles.optionsGrid}>
            <button
              className={`${styles.optionBtn} ${width === 'narrow' ? styles.activeOption : ''}`}
              onClick={() => setWidth('narrow')}
            >
              Dar (600px)
            </button>
            <button
              className={`${styles.optionBtn} ${width === 'medium' ? styles.activeOption : ''}`}
              onClick={() => setWidth('medium')}
            >
              Orta (800px)
            </button>
            <button
              className={`${styles.optionBtn} ${width === 'wide' ? styles.activeOption : ''}`}
              onClick={() => setWidth('wide')}
            >
              Geniş (1000px)
            </button>
            <button
              className={`${styles.optionBtn} ${width === 'full' ? styles.activeOption : ''}`}
              onClick={() => setWidth('full')}
            >
              Tam Ekran
            </button>
          </div>
        </div>

        {/* 3. Reading Theme Selector */}
        <div className={styles.section}>
          <span className={styles.sectionLabel}>Arka Plan</span>
          <div className={styles.colorOptions}>
            {/* Dark Theme */}
            <button
              className={`${styles.colorOption} ${theme === 'dark' ? styles.colorOptionActive : ''}`}
              style={{ backgroundColor: '#121319' }}
              onClick={() => setTheme('dark')}
              title="Koyu Tema"
            />
            {/* OLED Black Theme */}
            <button
              className={`${styles.colorOption} ${theme === 'oled' ? styles.colorOptionActive : ''}`}
              style={{ backgroundColor: '#000000', border: '1px solid #333' }}
              onClick={() => setTheme('oled')}
              title="OLED Siyah"
            />
            {/* Sepia Theme */}
            <button
              className={`${styles.colorOption} ${theme === 'sepia' ? styles.colorOptionActive : ''}`}
              style={{ backgroundColor: '#f4ecd8' }}
              onClick={() => setTheme('sepia')}
              title="Saman Rengi"
            />
            {/* Light Theme */}
            <button
              className={`${styles.colorOption} ${theme === 'light' ? styles.colorOptionActive : ''}`}
              style={{ backgroundColor: '#ffffff', border: '1px solid #ddd' }}
              onClick={() => setTheme('light')}
              title="Açık Tema"
            />
          </div>
        </div>

        {/* 4. Automatic Next Toggle */}
        {setAutoNext && (
          <div className={styles.section}>
            <div className={styles.toggleRow}>
              <span className={styles.sectionLabel} style={{ marginBottom: 0 }}>Otomatik Geçiş</span>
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
        )}
      </div>
    </>
  );
}

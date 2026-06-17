'use client';

import React from 'react';
import styles from './AdBanner.module.css';

interface AdBannerProps {
  slot?: string;
  format?: 'auto' | 'fluid' | 'rectangle' | 'horizontal';
  responsive?: boolean;
  style?: React.CSSProperties;
}

export default function AdBanner({
  slot = '1234567890',
  format = 'auto',
  responsive = true,
  style,
}: AdBannerProps) {
  // In development, show a premium simulation of the Google AdSense block
  const isDev = process.env.NODE_ENV === 'development';

  if (isDev) {
    return (
      <div className={styles.adPlaceholder} style={style}>
        <div className={styles.adBadge}>REKLAM</div>
        <span className={styles.adText}>Google AdSense Sponsorlu Bağlantı</span>
        <span className={styles.adSlot}>Slot ID: {slot} • Format: {format}</span>
      </div>
    );
  }

  // Production: Real Google AdSense tags
  return (
    <div className={styles.adContainer} style={style}>
      <ins
        className="adsbygoogle"
        style={{ display: 'block', ...style }}
        data-ad-client="ca-pub-YOUR_CLIENT_ID"
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive={responsive ? 'true' : 'false'}
      />
      <script
        dangerouslySetInnerHTML={{
          __html: '(adsbygoogle = window.adsbygoogle || []).push({});',
        }}
      />
    </div>
  );
}

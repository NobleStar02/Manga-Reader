'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Library, User } from 'lucide-react';
import styles from './MobileNav.module.css';

export default function MobileNav() {
  const pathname = usePathname();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  // Do not show on manga reading pages to avoid cluttering reading controls
  const isReaderPage = pathname.includes('/manga/') && pathname.split('/').length > 3;
  if (isReaderPage) return null;

  return (
    <div className={styles.mobileNav}>
      <Link href="/" className={`${styles.navItem} ${pathname === '/' ? styles.active : ''}`}>
        <Home size={20} />
        <span>Ana Sayfa</span>
      </Link>
      
      <Link href="/library" className={`${styles.navItem} ${pathname === '/library' ? styles.active : ''}`}>
        <Library size={20} />
        <span>Kütüphanem</span>
      </Link>
      
      <Link href="/profile" className={`${styles.navItem} ${pathname === '/profile' ? styles.active : ''}`}>
        <User size={20} />
        <span>Profil</span>
      </Link>
    </div>
  );
}

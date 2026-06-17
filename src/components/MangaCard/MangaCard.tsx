import React from 'react';
import Link from 'next/link';
import { Star, Eye } from 'lucide-react';
import styles from './MangaCard.module.css';

interface MangaCardProps {
  title: string;
  slug: string;
  coverUrl: string;
  rating: number;
  status: string;
  author: string;
  tags: string;
  views: number;
}

export default function MangaCard({
  title,
  slug,
  coverUrl,
  rating,
  status,
  author,
  tags,
  views,
}: MangaCardProps) {
  return (
    <Link href={`/manga/${slug}`} className={styles.card}>
      <div className={styles.imageWrapper}>
        {/* Cover image with fallback */}
        <img src={coverUrl} alt={title} className={styles.coverImage} />
        
        {/* Status Badge overlay */}
        <div className={styles.badgeOverlay}>
          <span className={`status-badge ${status === 'Ongoing' ? 'ongoing' : 'completed'}`}>
            {status === 'Ongoing' ? 'Güncel' : 'Bitti'}
          </span>
        </div>

        {/* Rating overlay */}
        <div className={styles.ratingOverlay}>
          <Star size={12} fill="currentColor" />
          <span>{rating.toFixed(1)}</span>
        </div>

        {/* Views overlay */}
        <div className={styles.viewsOverlay}>
          <Eye size={12} />
          <span>{views.toLocaleString()}</span>
        </div>
      </div>

      <div className={styles.info}>
        <h3 className={styles.title} title={title}>
          {title}
        </h3>
        <div className={styles.meta}>
          <span className={styles.author}>{author}</span>
          <span className={styles.tags}>{tags.split(',').slice(0, 3).join(', ')}</span>
        </div>
      </div>
    </Link>
  );
}

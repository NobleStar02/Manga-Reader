'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Play, ChevronLeft, ChevronRight, Star, Eye } from 'lucide-react';
import styles from './FeaturedSlider.module.css';

interface MangaSlide {
  id: string;
  title: string;
  slug: string;
  description: string;
  coverUrl: string;
  bannerUrl: string;
  tags: string;
  rating: number;
  views: number;
  author: string;
}

interface FeaturedSliderProps {
  slides: MangaSlide[];
}

export default function FeaturedSlider({ slides }: FeaturedSliderProps) {
  const [current, setCurrent] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  
  // Drag and Swipe gesture states
  const [startX, setStartX] = useState<number | null>(null);
  const [dragOffset, setDragOffset] = useState<number>(0);
  const [isDragging, setIsDragging] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);

  // High performance self-resetting autoplay
  useEffect(() => {
    if (slides.length <= 1 || isDragging || isHovered) return;
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [slides.length, isDragging, isHovered, current]);

  if (!slides || slides.length === 0) return null;

  const handlePrev = () => {
    setCurrent((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setCurrent((prev) => (prev + 1) % slides.length);
  };

  const handleDotClick = (idx: number) => {
    setCurrent(idx);
  };

  // Drag termination logic with optimized threshold
  const handleDragEnd = () => {
    if (!isDragging) return;
    const minSwipeDistance = 50; // Lowered to 50px for immediate, effortless sliding

    if (dragOffset < -minSwipeDistance) {
      handleNext(); // Dragged left -> next slide
    } else if (dragOffset > minSwipeDistance) {
      handlePrev(); // Dragged right -> prev slide
    }

    setIsDragging(false);
    setStartX(null);
    setDragOffset(0);
  };

  // Mouse Drag Events (Desktop)
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return; // Left click only
    setStartX(e.clientX);
    setIsDragging(true);
    setHasMoved(false);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || startX === null) return;
    e.preventDefault(); // Prevent text selections
    const offset = e.clientX - startX;
    setDragOffset(offset);
    if (Math.abs(offset) > 5) {
      setHasMoved(true);
    }
  };

  const handleMouseUp = () => {
    handleDragEnd();
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    if (isDragging) {
      handleDragEnd();
    }
  };

  // Touch Swipe Events (Mobile - Optimized for touch-action CSS)
  const handleTouchStart = (e: React.TouchEvent) => {
    const clientX = e.touches[0].clientX;
    setStartX(clientX);
    setIsDragging(true);
    setHasMoved(false);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || startX === null) return;
    const clientX = e.touches[0].clientX;
    const diffX = clientX - startX;
    setDragOffset(diffX);
    if (Math.abs(diffX) > 5) {
      setHasMoved(true);
    }
  };

  const handleTouchEnd = () => {
    handleDragEnd();
  };

  const handleLinkClick = (e: React.MouseEvent) => {
    if (hasMoved) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  return (
    <div
      className={`${styles.slider} ${isDragging ? styles.dragging : ''}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      {/* Horizontal Sliding Track with hardware-accelerated translate3d */}
      <div 
        className={styles.track}
        style={{
          transform: `translate3d(-${current * 100}%, 0, 0) translate3d(${dragOffset}px, 0, 0)`,
          transition: isDragging ? 'none' : 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {slides.map((slide) => (
          <div
            key={slide.id}
            className={styles.slide}
          >
            {/* Sharp Banner cover backdrop */}
            <div className={styles.backdrop}>
              <img
                src={slide.bannerUrl}
                alt=""
                className={styles.backdropImage}
                draggable="false"
              />
              <div className={styles.gradientOverlay} />
            </div>
            
            {/* Split screen content container */}
            <div className={styles.contentGrid}>
              {/* Left pane: Floating cover art card */}
              <div className={styles.coverPane}>
                <Link 
                  href={`/manga/${slide.slug}`} 
                  className={styles.coverLink} 
                  draggable="false"
                  onClick={handleLinkClick}
                >
                  <img
                    src={slide.coverUrl}
                    alt={slide.title}
                    className={styles.coverImage}
                    draggable="false"
                  />
                  <div className={styles.coverGlow} />
                </Link>
              </div>

              {/* Right pane: Interactive details */}
              <div className={styles.detailsPane}>
                <div className={styles.badgeRow}>
                  <span className={styles.badge}>ÖNE ÇIKAN SERİ</span>
                  <span className={styles.viewsBadge}>
                    <Eye size={12} />
                    <span>{slide.views.toLocaleString()}</span>
                  </span>
                </div>

                <h1 className={styles.title} title={slide.title}>
                  {slide.title}
                </h1>
                
                <p className={styles.author}>Yazar: <span>{slide.author}</span></p>

                {/* Rating indicators */}
                <div className={styles.ratingRow}>
                  <div className={styles.stars}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        size={14}
                        fill={i < Math.round(slide.rating) ? 'currentColor' : 'none'}
                        className={i < Math.round(slide.rating) ? styles.starFilled : styles.starEmpty}
                      />
                    ))}
                  </div>
                  <span className={styles.ratingText}>{slide.rating.toFixed(1)} Puan</span>
                </div>

                <p className={styles.description}>{slide.description}</p>
                
                {/* Dynamic tag pills */}
                <div className={styles.tagsRow}>
                  {slide.tags.split(',').slice(0, 4).map((tag) => (
                    <span key={tag} className={styles.tagPill}>
                      {tag.trim()}
                    </span>
                  ))}
                </div>
                
                <div className={styles.actions}>
                  <Link 
                    href={`/manga/${slide.slug}`} 
                    className={styles.btn} 
                    draggable="false"
                    onClick={handleLinkClick}
                  >
                    <Play size={16} fill="currentColor" />
                    <span>Hemen Oku</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Navigation arrows (left/right side) */}
      {slides.length > 1 && (
        <>
          <button
            onClick={handlePrev}
            className={`${styles.arrowBtn} ${styles.prevArrow}`}
            aria-label="Önceki"
            draggable="false"
          >
            <ChevronLeft size={24} />
          </button>
          
          <button
            onClick={handleNext}
            className={`${styles.arrowBtn} ${styles.nextArrow}`}
            aria-label="Sonraki"
            draggable="false"
          >
            <ChevronRight size={24} />
          </button>
        </>
      )}

      {/* Navigation dot controllers */}
      {slides.length > 1 && (
        <div className={styles.dots}>
          {slides.map((_, idx) => (
            <button
              key={idx}
              onClick={() => handleDotClick(idx)}
              className={`${styles.dot} ${idx === current ? styles.activeDot : ''}`}
              aria-label={`Slayt ${idx + 1}`}
              draggable="false"
            />
          ))}
        </div>
      )}
    </div>
  );
}

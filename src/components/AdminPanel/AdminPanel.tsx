/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { BookOpen, Layers, Eye, Star, Plus, Edit, Trash2, Layout, Database, Check } from 'lucide-react';
import styles from './AdminPanel.module.css';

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

interface Chapter {
  id: string;
  chapterNumber: number;
  title: string;
  slug: string;
  views: number;
  mangaId: string;
  mangaTitle: string;
}

interface SeoSetting {
  siteTitle: string;
  siteDescription: string;
  siteKeywords: string;
  googleVerification: string;
  titleTemplate: string;
}

const generateRandomId = () => {
  return Math.random().toString(36).substring(2, 9);
};

interface AdminPanelProps {
  stats: {
    totalMangas: number;
    totalChapters: number;
    totalMangaViews: number;
    totalChapterViews: number;
    popularMangas?: {
      id: string;
      title: string;
      coverUrl: string;
      views: number;
      rating: number;
      slug: string;
    }[];
    recentChapters?: {
      id: string;
      chapterNumber: number;
      title: string;
      views: number;
      mangaTitle: string;
      createdAt: string;
    }[];
    recentComments?: {
      id: string;
      content: string;
      username: string;
      avatar: string;
      mangaTitle: string;
      createdAt: string;
    }[];
  };
  mangas: Manga[];
  chapters: Chapter[];
  seo: SeoSetting;
}
interface Announcement {
  id: string;
  title: string;
  content: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function AdminPanel({ stats, mangas: initialMangas, chapters: initialChapters, seo: initialSeo }: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'manga' | 'chapter' | 'seo' | 'announcements'>('dashboard');
  
  // Announcements State
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annIsActive, setAnnIsActive] = useState(true);

  const fetchAnnouncements = async () => {
    try {
      const res = await fetch('/api/admin/announcements');
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.announcements)) {
          setAnnouncements(data.announcements);
        }
      }
    } catch (err) {
      console.error('Failed to fetch announcements:', err);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);
  
  // Dynamic lists states
  const [mangas, setMangas] = useState<Manga[]>(initialMangas);
  const [chapters, setChapters] = useState<Chapter[]>(initialChapters);

  // Manga Form State
  const [editingMangaId, setEditingMangaId] = useState<string | null>(null);
  const [mangaTitle, setMangaTitle] = useState('');
  const [mangaAltTitle, setMangaAltTitle] = useState('');
  const [mangaSlug, setMangaSlug] = useState('');
  const [mangaDesc, setMangaDesc] = useState('');
  const [mangaCoverUrl, setMangaCoverUrl] = useState('');
  const [mangaBannerUrl, setMangaBannerUrl] = useState('');
  const [mangaAuthor, setMangaAuthor] = useState('');
  const [mangaArtist, setMangaArtist] = useState('');
  const [mangaStatus, setMangaStatus] = useState('Ongoing');
  const [mangaRating, setMangaRating] = useState('4.8');
  const [mangaTags, setMangaTags] = useState('');

  // Chapter Form State
  const [selectedMangaId, setSelectedMangaId] = useState(initialMangas[0]?.id || '');
  const [chapterNumber, setChapterNumber] = useState('');
  const [chapterTitle, setChapterTitle] = useState('');
  const [chapterSlug, setChapterSlug] = useState('');
  const [chapterPages, setChapterPages] = useState('');

  // Chapter Bulk Upload Form State
  const [uploadMode, setUploadMode] = useState<'single' | 'bulk'>('single');
  const [bulkMangaId, setBulkMangaId] = useState(initialMangas[0]?.id || '');
  const [bulkText, setBulkText] = useState('');
  const [bulkChapters, setBulkChapters] = useState<Array<{
    id: string;
    chapterNumber: string;
    title: string;
    slug: string;
    pages: string;
    isExpanded: boolean;
    localFiles?: File[];
    uploadProgress?: string;
  }>>([]);
  const [isBulkUploading, setIsBulkUploading] = useState(false);
  const [bulkUploadingPagesMap, setBulkUploadingPagesMap] = useState<Record<string, string | null>>({});

  // SEO Form State
  const [siteTitle, setSiteTitle] = useState(initialSeo?.siteTitle || 'MangaRead');
  const [siteDescription, setSiteDescription] = useState(initialSeo?.siteDescription || '');
  const [siteKeywords, setSiteKeywords] = useState(initialSeo?.siteKeywords || '');
  const [googleVerification, setGoogleVerification] = useState(initialSeo?.googleVerification || '');
  const [titleTemplate, setTitleTemplate] = useState(initialSeo?.titleTemplate || '%s - MangaRead');

  // File Upload States
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadingPages, setUploadingPages] = useState<string | null>(null);

  // File Upload Handlers
  const handleImageUpload = async (file: File, type: 'cover' | 'banner' | 'pages') => {
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      if (response.ok) {
        return data.url;
      } else {
        alert(`Görsel Yükleme Hatası: ${data.error}`);
        return null;
      }
    } catch (err) {
      console.error(err);
      alert('Görsel yüklenirken bağlantı hatası oluştu.');
      return null;
    }
  };

  const handleCoverUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    const url = await handleImageUpload(file, 'cover');
    if (url) setMangaCoverUrl(url);
    setUploadingCover(false);
  };

  const handleBannerUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    const url = await handleImageUpload(file, 'banner');
    if (url) setMangaBannerUrl(url);
    setUploadingBanner(false);
  };

  const handlePagesUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const total = files.length;
    let successCount = 0;
    const uploadedUrls: string[] = [];

    for (let i = 0; i < total; i++) {
      setUploadingPages(`${i + 1}/${total} sayfa yükleniyor...`);
      const url = await handleImageUpload(files[i], 'pages');
      if (url) {
        uploadedUrls.push(url);
        successCount++;
      }
    }

    if (uploadedUrls.length > 0) {
      const currentText = chapterPages.trim();
      const newUrlsText = uploadedUrls.join('\n');
      setChapterPages(currentText ? `${currentText}\n${newUrlsText}` : newUrlsText);
      triggerNotification(`${successCount} sayfa başarıyla yüklendi!`);
    }
    setUploadingPages(null);
  };

  // Message notifications state
  const [notifyMsg, setNotifyMsg] = useState('');

  const triggerNotification = (msg: string) => {
    setNotifyMsg(msg);
    setTimeout(() => setNotifyMsg(''), 4000);
  };

  const convertTurkishToEnglish = (text: string) => {
    return text
      .replace(/Ğ/g, 'G')
      .replace(/ğ/g, 'g')
      .replace(/Ü/g, 'U')
      .replace(/ü/g, 'u')
      .replace(/Ş/g, 'S')
      .replace(/ş/g, 's')
      .replace(/İ/g, 'I')
      .replace(/ı/g, 'i')
      .replace(/Ö/g, 'O')
      .replace(/ö/g, 'o')
      .replace(/Ç/g, 'C')
      .replace(/ç/g, 'c');
  };

  // Autogenerate slugs helper (Turkish-aware)
  const handleTitleChange = (titleVal: string) => {
    setMangaTitle(titleVal);
    if (!editingMangaId) {
      const slugVal = convertTurkishToEnglish(titleVal)
        .toLowerCase()
        .replace(/[^a-z0-9 -]/g, '') // remove invalid chars
        .replace(/\s+/g, '-') // collapse whitespace and replace by -
        .replace(/-+/g, '-'); // collapse dashes
      setMangaSlug(slugVal);
    }
  };

  const handleChapterTitleChange = (titleVal: string) => {
    setChapterTitle(titleVal);
    const selectedManga = mangas.find((m) => m.id === selectedMangaId);
    if (selectedManga) {
      const chNum = chapterNumber || '1';
      setChapterSlug(`${selectedManga.slug}-bolum-${chNum}`);
    }
  };

  // Parse pages list from text area for visual previews & sorting
  const parsedPages = useMemo(() => {
    return chapterPages.split('\n')
      .map(p => p.trim())
      .filter(Boolean);
  }, [chapterPages]);

  // Reorder a page up in the list
  const movePageUp = (idx: number) => {
    if (idx === 0) return;
    const updated = [...parsedPages];
    const temp = updated[idx];
    updated[idx] = updated[idx - 1];
    updated[idx - 1] = temp;
    setChapterPages(updated.join('\n'));
  };

  // Reorder a page down in the list
  const movePageDown = (idx: number) => {
    if (idx === parsedPages.length - 1) return;
    const updated = [...parsedPages];
    const temp = updated[idx];
    updated[idx] = updated[idx + 1];
    updated[idx + 1] = temp;
    setChapterPages(updated.join('\n'));
  };

  // Delete a page from the list
  const deletePage = (idx: number) => {
    const updated = parsedPages.filter((_, i) => i !== idx);
    setChapterPages(updated.join('\n'));
  };

  // ANNOUNCEMENT OPERATIONS
  const handleAnnouncementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annContent.trim()) {
      alert('Lütfen başlık ve içerik girin.');
      return;
    }

    try {
      const res = await fetch('/api/admin/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: annTitle,
          content: annContent,
          isActive: annIsActive
        }),
      });

      if (res.ok) {
        setAnnTitle('');
        setAnnContent('');
        setAnnIsActive(true);
        fetchAnnouncements();
        alert('Duyuru başarıyla yayınlandı!');
      } else {
        const data = await res.json();
        alert(data.error || 'Duyuru eklenirken bir hata oluştu.');
      }
    } catch (err) {
      console.error('Submit announcement error:', err);
      alert('Duyuru eklenirken hata oluştu.');
    }
  };

  const handleAnnouncementDelete = async (id: string) => {
    if (!confirm('Bu duyuruyu silmek istediğinizden emin misiniz?')) return;

    try {
      const res = await fetch(`/api/admin/announcements?id=${id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        fetchAnnouncements();
      } else {
        alert('Duyuru silinirken hata oluştu.');
      }
    } catch (err) {
      console.error('Delete announcement error:', err);
      alert('Duyuru silinirken hata oluştu.');
    }
  };

  // MANGA OPERATIONS
  const handleMangaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!mangaTitle || !mangaSlug) {
      alert('Başlık ve URL Slug zorunludur!');
      return;
    }

    const payload = {
      id: editingMangaId,
      title: mangaTitle,
      alternativeTitle: mangaAltTitle,
      slug: mangaSlug,
      description: mangaDesc,
      coverUrl: mangaCoverUrl,
      bannerUrl: mangaBannerUrl,
      author: mangaAuthor,
      artist: mangaArtist,
      status: mangaStatus,
      rating: parseFloat(mangaRating),
      tags: mangaTags,
    };

    try {
      const method = editingMangaId ? 'PUT' : 'POST';
      const response = await fetch('/api/admin/mangas', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (response.ok) {
        if (editingMangaId) {
          setMangas(mangas.map((m) => (m.id === editingMangaId ? data : m)));
          triggerNotification('Manga başarıyla güncellendi!');
        } else {
          setMangas([data, ...mangas]);
          triggerNotification('Yeni manga başarıyla eklendi!');
        }
        resetMangaForm();
      } else {
        alert(`Hata: ${data.error}`);
      }
    } catch (err) {
      console.error(err);
      alert('İşlem başarısız oldu.');
    }
  };

  const handleEditMangaClick = (manga: Manga) => {
    setEditingMangaId(manga.id);
    setMangaTitle(manga.title);
    setMangaAltTitle(manga.alternativeTitle);
    setMangaSlug(manga.slug);
    setMangaDesc(manga.description);
    setMangaCoverUrl(manga.coverUrl);
    setMangaBannerUrl(manga.bannerUrl);
    setMangaAuthor(manga.author);
    setMangaArtist(manga.artist);
    setMangaStatus(manga.status);
    setMangaRating(manga.rating.toString());
    setMangaTags(manga.tags);
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  };

  const handleDeleteMangaClick = async (id: string) => {
    if (!confirm('Bu mangayı ve tüm bağlı bölümlerini silmek istediğinize emin misiniz?')) return;

    try {
      const response = await fetch(`/api/admin/mangas?id=${id}`, { method: 'DELETE' });
      if (response.ok) {
        setMangas(mangas.filter((m) => m.id !== id));
        triggerNotification('Manga silindi!');
      } else {
        alert('Silme işlemi başarısız.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const resetMangaForm = () => {
    setEditingMangaId(null);
    setMangaTitle('');
    setMangaAltTitle('');
    setMangaSlug('');
    setMangaDesc('');
    setMangaCoverUrl('');
    setMangaBannerUrl('');
    setMangaAuthor('');
    setMangaArtist('');
    setMangaStatus('Ongoing');
    setMangaRating('4.8');
    setMangaTags('');
  };

  // CHAPTER OPERATIONS
  const handleChapterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedMangaId || !chapterNumber || !chapterTitle || !chapterSlug) {
      alert('Tüm alanları doldurmanız zorunludur!');
      return;
    }

    const payload = {
      mangaId: selectedMangaId,
      chapterNumber: parseFloat(chapterNumber),
      title: chapterTitle,
      slug: chapterSlug,
      pages: chapterPages
    };

    try {
      const response = await fetch('/api/admin/chapters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (response.ok) {
        const mangaObj = mangas.find((m) => m.id === selectedMangaId);
        const newCh: Chapter = {
          id: data.id,
          chapterNumber: data.chapterNumber,
          title: data.title,
          slug: data.slug,
          views: data.views,
          mangaId: data.mangaId,
          mangaTitle: mangaObj ? mangaObj.title : 'Bilinmeyen Manga',
        };
        setChapters([newCh, ...chapters]);
        triggerNotification('Yeni bölüm başarıyla yüklendi!');
        resetChapterForm();
      } else {
        alert(`Hata: ${data.error}`);
      }
    } catch (err) {
      console.error(err);
      alert('Bölüm eklenemedi.');
    }
  };

  const handleDeleteChapterClick = async (id: string) => {
    if (!confirm('Bu bölümü silmek istediğinize emin misiniz?')) return;

    try {
      const response = await fetch(`/api/admin/chapters?id=${id}`, { method: 'DELETE' });
      if (response.ok) {
        setChapters(chapters.filter((c) => c.id !== id));
        triggerNotification('Bölüm silindi!');
      } else {
        alert('Silme başarısız.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const resetChapterForm = () => {
    setChapterNumber('');
    setChapterTitle('');
    setChapterSlug('');
    setChapterPages('');
  };

  // CHAPTER BULK OPERATIONS
  const generateBulkChapterSlug = (mangaId: string, chNum: string) => {
    const selectedManga = mangas.find((m) => m.id === mangaId);
    if (selectedManga) {
      const sanitizedNum = convertTurkishToEnglish(chNum).toLowerCase().trim().replace(/[^a-z0-9.-]/g, '').replace(/\s+/g, '-');
      return `${selectedManga.slug}-bolum-${sanitizedNum}`;
    }
    return `bolum-${chNum.trim()}`;
  };

  const handleBulkTextParse = () => {
    if (!bulkText.trim()) {
      alert('Ayrıştırılacak metin boş olamaz!');
      return;
    }

    try {
      // Split by --- dividers
      const blocks = bulkText.split('---').map(block => block.trim()).filter(Boolean);
      
      const newChapters = blocks.map((block, idx) => {
        const lines = block.split('\n').map(line => line.trim()).filter(Boolean);
        if (lines.length === 0) return null;

        // First line contains ChapterNumber | ChapterTitle
        const header = lines[0];
        let chNum = '';
        let chTitle = '';

        if (header.includes('|')) {
          const parts = header.split('|');
          chNum = parts[0].trim();
          chTitle = parts[1].trim();
        } else {
          // Fallback check if the line starts with a number
          const match = header.match(/^([0-9.]+)/);
          if (match) {
            chNum = match[1];
            chTitle = header.substring(chNum.length).replace(/^[-:\s]+/, '').trim();
          } else {
            chNum = (idx + 1).toString();
            chTitle = header;
          }
        }

        // Remaining lines are image URLs
        const urls = lines.slice(1);
        const pagesStr = urls.join('\n');
        
        // Auto-generate slug
        const slug = generateBulkChapterSlug(bulkMangaId, chNum);

        return {
          id: generateRandomId(),
          chapterNumber: chNum,
          title: chTitle || `Bölüm ${chNum}`,
          slug,
          pages: pagesStr,
          isExpanded: false
        };
      }).filter((c): c is NonNullable<typeof c> => c !== null);

      if (newChapters.length === 0) {
        alert('Hiçbir bölüm ayrıştırılamadı. Formatı kontrol edin.');
        return;
      }

      setBulkChapters([...bulkChapters, ...newChapters]);
      setBulkText(''); // Clear paste area
      triggerNotification(`${newChapters.length} bölüm başarıyla ayrıştırıldı!`);
    } catch (err) {
      console.error(err);
      alert('Metin ayrıştırılırken hata oluştu. Lütfen formatı kontrol edin.');
    }
  };

  const handleAddEmptyBulkRow = () => {
    let nextNum = '1';
    if (bulkChapters.length > 0) {
      const numbers = bulkChapters.map(c => parseFloat(c.chapterNumber)).filter(n => !isNaN(n));
      if (numbers.length > 0) {
        nextNum = (Math.max(...numbers) + 1).toString();
      }
    }
    const slug = generateBulkChapterSlug(bulkMangaId, nextNum);
    const newCh = {
      id: generateRandomId(),
      chapterNumber: nextNum,
      title: `Bölüm ${nextNum}`,
      slug,
      pages: '',
      isExpanded: true
    };
    setBulkChapters([...bulkChapters, newCh]);
  };

  const handleRemoveBulkChapter = (id: string) => {
    setBulkChapters(bulkChapters.filter(c => c.id !== id));
  };

  const handleBulkChapterChange = (id: string, field: 'chapterNumber' | 'title' | 'slug' | 'pages', value: string) => {
    setBulkChapters(bulkChapters.map(c => {
      if (c.id !== id) return c;
      const updated = { ...c, [field]: value };
      
      // Auto-update slug if chapterNumber changes
      if (field === 'chapterNumber') {
        updated.slug = generateBulkChapterSlug(bulkMangaId, value);
      }
      return updated;
    }));
  };

  const handleToggleBulkChapterExpand = (id: string) => {
    setBulkChapters(bulkChapters.map(c => c.id === id ? { ...c, isExpanded: !c.isExpanded } : c));
  };

  const resetBulkForm = () => {
    setBulkText('');
    setBulkChapters([]);
  };

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!bulkMangaId) {
      alert('Lütfen bir manga seçin!');
      return;
    }

    if (bulkChapters.length === 0) {
      alert('Yüklenecek hiçbir bölüm yok! Klasör seçin veya metin yapıştırıp ayrıştırın.');
      return;
    }

    // Client-side validations
    for (let i = 0; i < bulkChapters.length; i++) {
      const ch = bulkChapters[i];
      if (!ch.chapterNumber.trim() || !ch.title.trim() || !ch.slug.trim()) {
        alert(`Hata: ${i + 1}. sıradaki bölümün numarası, başlığı ve slug alanları dolu olmalıdır!`);
        return;
      }
      if (isNaN(parseFloat(ch.chapterNumber))) {
        alert(`Hata: ${i + 1}. sıradaki bölüm numarası geçerli bir sayı olmalıdır (Örn: 1 veya 1.5)!`);
        return;
      }
    }

    setIsBulkUploading(true);

    try {
      const updatedChapters = [...bulkChapters];

      // 1. Sequentially upload any staged local files first
      for (let i = 0; i < updatedChapters.length; i++) {
        const ch = updatedChapters[i];
        if (ch.localFiles && ch.localFiles.length > 0) {
          const total = ch.localFiles.length;
          const uploadedUrls: string[] = [];

          for (let fileIdx = 0; fileIdx < total; fileIdx++) {
            const file = ch.localFiles[fileIdx];
            const progressMsg = `Sayfa ${fileIdx + 1}/${total} yükleniyor...`;

            // Update individual progress and global status
            setBulkChapters(prev => prev.map(item => item.id === ch.id ? { ...item, uploadProgress: progressMsg } : item));

            const url = await handleImageUpload(file, 'pages');
            if (url) {
              uploadedUrls.push(url);
            } else {
              throw new Error(`Bölüm ${ch.chapterNumber} için "${file.name}" görseli yüklenemedi.`);
            }
          }

          // Clear local files and set pages URLs
          const joinedUrls = uploadedUrls.join('\n');
          ch.pages = joinedUrls;
          ch.localFiles = [];
          ch.uploadProgress = undefined;

          // Update state for this specific row card
          setBulkChapters(prev => prev.map(item => item.id === ch.id ? { ...item, pages: joinedUrls, localFiles: [], uploadProgress: undefined } : item));
        }
      }

      // 2. Dispatch payload with live uploaded page URLs
      const payload = {
        mangaId: bulkMangaId,
        chapters: updatedChapters.map(ch => ({
          chapterNumber: parseFloat(ch.chapterNumber),
          title: ch.title,
          slug: ch.slug,
          pages: ch.pages.split('\n').map(p => p.trim()).filter(Boolean)
        }))
      };

      const response = await fetch('/api/admin/chapters/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (response.ok) {
        triggerNotification(`Başarılı! ${data.count} bölüm toplu olarak sisteme eklendi.`);
        
        // Update local state list
        const mangaObj = mangas.find((m) => m.id === bulkMangaId);
        const newChapters: Chapter[] = data.chapters.map((ch: {
          id: string;
          chapterNumber: number;
          title: string;
          slug: string;
          views: number;
          mangaId: string;
        }) => ({
          id: ch.id,
          chapterNumber: ch.chapterNumber,
          title: ch.title,
          slug: ch.slug,
          views: ch.views,
          mangaId: ch.mangaId,
          mangaTitle: mangaObj ? mangaObj.title : 'Bilinmeyen Manga',
        }));

        setChapters([...newChapters, ...chapters]);
        resetBulkForm();
        setUploadMode('single'); // Switch back to single mode
      } else {
        alert(`Hata: ${data.error}`);
      }
    } catch (err: unknown) {
      console.error(err);
      const errMsg = err instanceof Error ? err.message : 'Toplu yükleme sırasında bir hata oluştu.';
      alert(errMsg);
    } finally {
      setIsBulkUploading(false);
      // Ensure all progress indicators are reset
      setBulkChapters(prev => prev.map(item => ({ ...item, uploadProgress: undefined })));
    }
  };

  const handleBulkPagesUploadChange = async (chId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const total = files.length;
    let successCount = 0;
    const uploadedUrls: string[] = [];

    // Set uploading state for this specific chapter row
    setBulkUploadingPagesMap(prev => ({ ...prev, [chId]: `1/${total} sayfa yükleniyor...` }));

    for (let i = 0; i < total; i++) {
      setBulkUploadingPagesMap(prev => ({ ...prev, [chId]: `${i + 1}/${total} sayfa yükleniyor...` }));
      const url = await handleImageUpload(files[i], 'pages');
      if (url) {
        uploadedUrls.push(url);
        successCount++;
      }
    }

    if (uploadedUrls.length > 0) {
      // Find the chapter and append pages
      setBulkChapters(prev => prev.map(c => {
        if (c.id !== chId) return c;
        const currentText = c.pages.trim();
        const newUrlsText = uploadedUrls.join('\n');
        return {
          ...c,
          pages: currentText ? `${currentText}\n${newUrlsText}` : newUrlsText
        };
      }));
      triggerNotification(`${successCount} sayfa bölüm için başarıyla yüklendi!`);
    }

    setBulkUploadingPagesMap(prev => ({ ...prev, [chId]: null }));
  };

  const handleTxtFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.txt')) {
      alert('Lütfen yalnızca .txt uzantılı bir metin dosyası seçin!');
      return;
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result;
      if (typeof text === 'string') {
        setBulkText(text);
        triggerNotification('Metin dosyası başarıyla yüklendi!');
      }
    };
    reader.onerror = () => {
      alert('Dosya okunurken bir hata oluştu.');
    };
    reader.readAsText(file);
  };

  const handleDeviceFolderImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList = Array.from(files);
    
    // Group files by parent directory name
    const groups: Record<string, File[]> = {};
    
    fileList.forEach(file => {
      // Keep only images
      if (!file.type.startsWith('image/')) return;
      
      const parts = file.webkitRelativePath.split('/');
      if (parts.length < 2) return;
      
      // If parent/sub/page.png, group by "sub" (parts[parts.length-2]). If parent/page.png, group by "parent" (parts[0]).
      const chapterName = parts.length >= 3 ? parts[parts.length - 2] : parts[0];
      
      if (!groups[chapterName]) {
        groups[chapterName] = [];
      }
      groups[chapterName].push(file);
    });

    const chapterFolders = Object.keys(groups);
    if (chapterFolders.length === 0) {
      alert('Seçilen klasörde hiçbir geçerli görsel bulunamadı!');
      return;
    }

    // Natural sorting function for files by filename
    const naturalSortFiles = (filesArray: File[]) => {
      filesArray.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
    };

    const newChapters = chapterFolders.map(folderName => {
      const folderFiles = groups[folderName];
      naturalSortFiles(folderFiles);
      
      // Extract chapter number
      const numMatch = folderName.match(/([0-9.]+)/);
      const chNum = numMatch ? numMatch[1] : (bulkChapters.length + 1).toString();
      
      const title = folderName.trim() || `Bölüm ${chNum}`;
      const slug = generateBulkChapterSlug(bulkMangaId, chNum);
      
      return {
        id: generateRandomId(),
        chapterNumber: chNum,
        title,
        slug,
        pages: '',
        isExpanded: false,
        localFiles: folderFiles
      };
    });

    setBulkChapters(prev => [...prev, ...newChapters]);
    triggerNotification(`Cihazdan ${newChapters.length} adet bölüm başarıyla içe aktarıldı!`);
    
    // Reset file input value
    e.target.value = '';
  };

  const handleDirectImagesImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const folderFiles = Array.from(files).filter(file => file.type.startsWith('image/'));
    if (folderFiles.length === 0) {
      alert('Seçilen dosyalar arasında geçerli görsel bulunamadı!');
      return;
    }

    // Natural sort files by filename
    folderFiles.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

    // Determine next chapter number
    let nextNum = '1';
    if (bulkChapters.length > 0) {
      const numbers = bulkChapters.map(c => parseFloat(c.chapterNumber)).filter(n => !isNaN(n));
      if (numbers.length > 0) {
        nextNum = (Math.max(...numbers) + 1).toString();
      }
    }

    const slug = generateBulkChapterSlug(bulkMangaId, nextNum);
    const newCh = {
      id: generateRandomId(),
      chapterNumber: nextNum,
      title: `Bölüm ${nextNum}`,
      slug,
      pages: '',
      isExpanded: true,
      localFiles: folderFiles
    };

    setBulkChapters(prev => [...prev, newCh]);
    triggerNotification(`Cihazdan ${folderFiles.length} görsel seçilerek yeni bölüm oluşturuldu!`);
    
    // Reset file input
    e.target.value = '';
  };

  // SEO OPERATIONS
  const handleSeoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!siteTitle) {
      alert('Site Başlığı zorunludur!');
      return;
    }

    const payload = {
      siteTitle,
      siteDescription,
      siteKeywords,
      googleVerification,
      titleTemplate
    };

    try {
      const response = await fetch('/api/admin/seo', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (response.ok) {
        triggerNotification('SEO Ayarları başarıyla kaydedildi!');
      } else {
        alert(`Hata: ${data.error}`);
      }
    } catch (err) {
      console.error(err);
      alert('İşlem başarısız oldu.');
    }
  };

  return (
    <div className={styles.adminPage}>
      {/* Admin Panel Header */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Yönetim Paneli</h1>
          <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.9rem', marginTop: '4px' }}>
            Manga kütüphanesini ve bölümleri yönetin.
          </p>
        </div>

        {/* Dynamic Notification Bubble */}
        {notifyMsg && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            color: '#34d399',
            padding: '10px 20px',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.85rem',
            fontWeight: 700
          }}>
            <Check size={16} />
            <span>{notifyMsg}</span>
          </div>
        )}
      </div>

      {/* Tabs navigation toolbar */}
      <div className={styles.tabs}>
        <button
          className={`${styles.tabBtn} ${activeTab === 'dashboard' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          Genel Özet
        </button>
        <button
          className={`${styles.tabBtn} ${activeTab === 'manga' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('manga')}
        >
          Manga Yönetimi
        </button>
        <button
          className={`${styles.tabBtn} ${activeTab === 'chapter' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('chapter')}
        >
          Bölüm Yönetimi
        </button>
        <button
          className={`${styles.tabBtn} ${activeTab === 'seo' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('seo')}
        >
          SEO Ayarları
        </button>
        <button
          className={`${styles.tabBtn} ${activeTab === 'announcements' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('announcements')}
        >
          Duyurular
        </button>
      </div>

      {/* TAB 1: DASHBOARD STATS */}
      {activeTab === 'dashboard' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {/* Top dynamic aggregate numbers grid */}
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={styles.iconWrapper}>
                <BookOpen size={24} />
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statLabel}>Toplam Manga</span>
                <span className={styles.statValue}>{stats.totalMangas}</span>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.iconWrapper}>
                <Layers size={24} />
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statLabel}>Toplam Bölüm</span>
                <span className={styles.statValue}>{stats.totalChapters}</span>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={`${styles.iconWrapper} ${styles.iconWrapperPink}`}>
                <Eye size={24} />
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statLabel}>Manga Okunma</span>
                <span className={styles.statValue}>{stats.totalMangaViews.toLocaleString()}</span>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={`${styles.iconWrapper} ${styles.iconWrapperPink}`}>
                <Database size={24} />
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statLabel}>Bölüm Tıklanma</span>
                <span className={styles.statValue}>{stats.totalChapterViews.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Premium Dynamic Analytical Summary Layout */}
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', 
            gap: '24px',
            width: '100%' 
          }}>
            {/* Left: Popular Mangas & Recent Chapters */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Popular Mangas Card */}
              {stats.popularMangas && stats.popularMangas.length > 0 && (
                <div className={styles.formCard} style={{ margin: 0, padding: '20px' }}>
                  <h3 className={styles.formTitle} style={{ fontSize: '1.05rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Star size={16} fill="currentColor" style={{ color: 'hsl(var(--accent-gold))' }} />
                    <span>En Popüler Mangalar</span>
                  </h3>
                  <div className={styles.tableContainer} style={{ background: 'transparent', border: 'none', margin: 0 }}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th className={styles.th} style={{ padding: '8px 12px', fontSize: '0.75rem' }}>Manga</th>
                          <th className={styles.th} style={{ padding: '8px 12px', fontSize: '0.75rem', textAlign: 'center' }}>Puan</th>
                          <th className={styles.th} style={{ padding: '8px 12px', fontSize: '0.75rem', textAlign: 'right' }}>Okunma</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.popularMangas.map((m) => (
                          <tr key={m.id} className={styles.tr}>
                            <td className={styles.td} style={{ padding: '8px 12px' }}>
                              <div className={styles.mangaRowInfo}>
                                <img src={m.coverUrl} alt="" className={styles.miniCover} style={{ width: '28px', height: '38px' }} />
                                <div className={styles.mangaRowTitle} style={{ fontSize: '0.8rem', fontWeight: 600 }}>{m.title}</div>
                              </div>
                            </td>
                            <td className={styles.td} style={{ padding: '8px 12px', textAlign: 'center', fontSize: '0.8rem', color: 'hsl(var(--accent-gold))', fontWeight: 700 }}>
                              {m.rating.toFixed(1)}
                            </td>
                            <td className={styles.td} style={{ padding: '8px 12px', textAlign: 'right', fontSize: '0.8rem', fontWeight: 600 }}>
                              {m.views.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Recent Chapters Card */}
              {stats.recentChapters && stats.recentChapters.length > 0 && (
                <div className={styles.formCard} style={{ margin: 0, padding: '20px' }}>
                  <h3 className={styles.formTitle} style={{ fontSize: '1.05rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Layers size={16} style={{ color: 'hsl(var(--primary))' }} />
                    <span>Son Eklenen Bölümler</span>
                  </h3>
                  <div className={styles.tableContainer} style={{ background: 'transparent', border: 'none', margin: 0 }}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th className={styles.th} style={{ padding: '8px 12px', fontSize: '0.75rem' }}>Manga</th>
                          <th className={styles.th} style={{ padding: '8px 12px', fontSize: '0.75rem', textAlign: 'center' }}>Bölüm</th>
                          <th className={styles.th} style={{ padding: '8px 12px', fontSize: '0.75rem', textAlign: 'right' }}>Okunma</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.recentChapters.map((c) => (
                          <tr key={c.id} className={styles.tr}>
                            <td className={styles.td} style={{ padding: '8px 12px', fontSize: '0.8rem', fontWeight: 600 }}>
                              {c.mangaTitle}
                            </td>
                            <td className={styles.td} style={{ padding: '8px 12px', textAlign: 'center', fontSize: '0.8rem', fontWeight: 700 }}>
                              Bölüm {c.chapterNumber}
                            </td>
                            <td className={styles.td} style={{ padding: '8px 12px', textAlign: 'right', fontSize: '0.8rem', fontWeight: 600 }}>
                              {c.views.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Recent Comments feed */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {stats.recentComments && stats.recentComments.length > 0 ? (
                <div className={styles.formCard} style={{ margin: 0, padding: '20px', flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                  <h3 className={styles.formTitle} style={{ fontSize: '1.05rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--secondary)) 100%)',
                      color: '#fff',
                      fontSize: '0.7rem'
                    }}>
                      💬
                    </span>
                    <span>Son Okuyucu Yorumları</span>
                  </h3>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', flexGrow: 1 }}>
                    {stats.recentComments.map((com) => (
                      <div key={com.id} style={{
                        background: 'rgba(255, 255, 255, 0.02)',
                        border: '1px solid hsl(var(--border-subtle))',
                        borderRadius: 'var(--radius-sm)',
                        padding: '12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{
                              width: '24px',
                              height: '24px',
                              borderRadius: '50%',
                              background: 'linear-gradient(135deg, #a78bfa 0%, #ff2e93 100%)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              color: '#fff'
                            }}>
                              {com.username.substring(0, 2).toUpperCase()}
                            </div>
                            <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>{com.username}</span>
                          </div>
                          <span style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))' }}>
                            {new Date(com.createdAt).toLocaleDateString('tr-TR')}
                          </span>
                        </div>
                        <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))', fontStyle: 'italic', margin: 0 }}>
                          &quot;{com.content}&quot;
                        </p>
                        <span style={{ fontSize: '0.7rem', color: 'hsl(var(--primary))', fontWeight: 600 }}>
                          Manga: {com.mangaTitle}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className={styles.formCard} style={{ margin: 0, padding: '20px', flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '2rem' }}>💬</span>
                  <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.85rem', margin: 0 }}>
                    Henüz yorum yapılmamış.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Welcome Intro Card */}
          <div className={styles.formCard} style={{ margin: 0 }}>
            <h2 className={styles.formTitle}>MangaRead Admin Arayüzüne Hoş Geldiniz</h2>
            <p style={{ color: 'hsl(var(--text-secondary))', lineHeight: 1.6, fontSize: '0.95rem', margin: 0 }}>
              Manga Yönetimi veya Bölüm Yönetimi sekmelerine geçerek anında yeni manga ekleyebilir, mevcut kitapları güncelleyebilir veya bölümlerine yeni sayfalar yükleyebilirsiniz. Yapılan değişiklikler ana sayfada ve okuma sayfalarında anında güncellenir.
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: MANGA MANAGEMENT */}
      {activeTab === 'manga' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {/* Mangas list table */}
          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>Manga Adı</th>
                  <th className={styles.th}>Yazar</th>
                  <th className={styles.th}>Durum</th>
                  <th className={styles.th}>Rating</th>
                  <th className={styles.th}>Okunma</th>
                  <th className={styles.th}>Aksiyonlar</th>
                </tr>
              </thead>
              <tbody>
                {mangas.map((m) => (
                  <tr key={m.id} className={styles.tr}>
                    <td className={styles.td}>
                      <div className={styles.mangaRowInfo}>
                        <img src={m.coverUrl} alt="" className={styles.miniCover} />
                        <div>
                          <div className={styles.mangaRowTitle}>{m.title}</div>
                          <div style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>{m.slug}</div>
                        </div>
                      </div>
                    </td>
                    <td className={styles.td}>{m.author}</td>
                    <td className={styles.td}>
                      <span className={`status-badge ${m.status === 'Ongoing' ? 'ongoing' : 'completed'}`}>
                        {m.status === 'Ongoing' ? 'Güncel' : 'Bitti'}
                      </span>
                    </td>
                    <td className={styles.td} style={{ color: 'hsl(var(--accent-gold))', fontWeight: 700 }}>
                      {m.rating.toFixed(1)}
                    </td>
                    <td className={styles.td}>{m.views.toLocaleString()}</td>
                    <td className={styles.td}>
                      <button
                        className={`${styles.actionBtn} ${styles.btnEdit}`}
                        onClick={() => handleEditMangaClick(m)}
                        title="Düzenle"
                      >
                        <Edit size={14} />
                      </button>
                      <button
                        className={`${styles.actionBtn} ${styles.btnDelete}`}
                        onClick={() => handleDeleteMangaClick(m.id)}
                        title="Sil"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add / Edit Manga Form Card */}
          <div className={styles.formCard}>
            <h2 className={styles.formTitle}>
              {editingMangaId ? 'Manga Güncelle' : 'Yeni Manga Ekle'}
            </h2>
            <form className={styles.formGrid} onSubmit={handleMangaSubmit}>
              <div className={styles.inputGroup}>
                <label className={styles.label}>Manga Adı</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="Örn: One Piece"
                  value={mangaTitle}
                  onChange={(e) => handleTitleChange(e.target.value)}
                />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.label}>Diğer Adı (Alternatif Başlık)</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="Örn: Tek Parça"
                  value={mangaAltTitle}
                  onChange={(e) => setMangaAltTitle(e.target.value)}
                />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.label}>URL Slug (Benzersiz)</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="Örn: one-piece"
                  value={mangaSlug}
                  onChange={(e) => setMangaSlug(e.target.value)}
                  disabled={!!editingMangaId}
                />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.label}>Türler (Virgülle Ayırın)</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="Örn: Aksiyon, Macera, Shounen"
                  value={mangaTags}
                  onChange={(e) => setMangaTags(e.target.value)}
                />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.label}>Yazar</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="Eiichiro Oda"
                  value={mangaAuthor}
                  onChange={(e) => setMangaAuthor(e.target.value)}
                />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.label}>Çizer</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="Eiichiro Oda"
                  value={mangaArtist}
                  onChange={(e) => setMangaArtist(e.target.value)}
                />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.label}>Kapak Resmi</label>
                <div className={styles.uploadWrapper}>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="/covers/cyberpunk_samurai.png"
                    value={mangaCoverUrl}
                    onChange={(e) => setMangaCoverUrl(e.target.value)}
                  />
                  <label className={styles.uploadBtn}>
                    {uploadingCover ? 'Yükleniyor...' : 'Dosya Seç'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCoverUploadChange}
                      style={{ display: 'none' }}
                      disabled={uploadingCover}
                    />
                  </label>
                </div>
                <span className={styles.helperText}>
                  * Önerilen Boyut: 800 x 1200 px (3:4 dikey oran önerilir).
                </span>
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.label}>Geniş Afiş Resmi</label>
                <div className={styles.uploadWrapper}>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="/covers/cyberpunk_samurai.png"
                    value={mangaBannerUrl}
                    onChange={(e) => setMangaBannerUrl(e.target.value)}
                  />
                  <label className={styles.uploadBtn}>
                    {uploadingBanner ? 'Yükleniyor...' : 'Dosya Seç'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleBannerUploadChange}
                      style={{ display: 'none' }}
                      disabled={uploadingBanner}
                    />
                  </label>
                </div>
                <span className={styles.helperText}>
                  * Önerilen Boyut: 1920 x 1080 px (16:9 geniş ekran önerilir).
                </span>
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.label}>Durum</label>
                <select
                  className={styles.select}
                  value={mangaStatus}
                  onChange={(e) => setMangaStatus(e.target.value)}
                >
                  <option value="Ongoing">Devam Ediyor (Ongoing)</option>
                  <option value="Completed">Tamamlandı (Completed)</option>
                </select>
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.label}>Değerlendirme Puanı</label>
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  max="5"
                  className={styles.input}
                  value={mangaRating}
                  onChange={(e) => setMangaRating(e.target.value)}
                />
              </div>

              <div className={`${styles.inputGroup} ${styles.inputGroupFull}`}>
                <label className={styles.label}>Özet (Açıklama)</label>
                <textarea
                  className={styles.textarea}
                  placeholder="Manga konusu..."
                  value={mangaDesc}
                  onChange={(e) => setMangaDesc(e.target.value)}
                />
              </div>

              <div className={`${styles.inputGroupFull} ${styles.actions}`} style={{ display: 'flex', gap: '8px', alignSelf: 'flex-end', justifyContent: 'flex-end' }}>
                {editingMangaId && (
                  <button type="button" className={styles.btnSecondary} style={{ padding: '10px 24px' }} onClick={resetMangaForm}>
                    Vazgeç
                  </button>
                )}
                <button type="submit" className={styles.btnSubmit}>
                  {editingMangaId ? 'Manga Güncelle' : 'Manga Ekle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 3: CHAPTER MANAGEMENT */}
      {activeTab === 'chapter' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {/* Chapters table */}
          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>Manga</th>
                  <th className={styles.th}>Bölüm No</th>
                  <th className={styles.th}>Bölüm Adı</th>
                  <th className={styles.th}>Görüntülenme</th>
                  <th className={styles.th}>Aksiyon</th>
                </tr>
              </thead>
              <tbody>
                {chapters.map((ch) => (
                  <tr key={ch.id} className={styles.tr}>
                    <td className={styles.td} style={{ fontWeight: 700 }}>{ch.mangaTitle}</td>
                    <td className={styles.td}>Bölüm {ch.chapterNumber}</td>
                    <td className={styles.td} style={{ color: 'hsl(var(--text-secondary))' }}>{ch.title}</td>
                    <td className={styles.td}>{ch.views.toLocaleString()}</td>
                    <td className={styles.td}>
                      <button
                        className={`${styles.actionBtn} ${styles.btnDelete}`}
                        onClick={() => handleDeleteChapterClick(ch.id)}
                        title="Bölümü Sil"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Sub-tab selection toolbar */}
          <div className={styles.subTabsContainer}>
            <button
              type="button"
              className={`${styles.subTabBtn} ${uploadMode === 'single' ? styles.activeSubTab : ''}`}
              onClick={() => setUploadMode('single')}
            >
              Tekli Bölüm Yükle
            </button>
            <button
              type="button"
              className={`${styles.subTabBtn} ${uploadMode === 'bulk' ? styles.activeSubTab : ''}`}
              onClick={() => setUploadMode('bulk')}
            >
              Toplu Bölüm Yükle
            </button>
          </div>

          {/* Add Single Chapter Form */}
          {uploadMode === 'single' && (
            <div className={styles.formCard}>
              <h2 className={styles.formTitle}>Yeni Bölüm Yükle (Tekli)</h2>
              <form className={styles.formGrid} onSubmit={handleChapterSubmit}>
                <div className={styles.inputGroup}>
                  <label className={styles.label}>Manga Seçin</label>
                  <select
                    className={styles.select}
                    value={selectedMangaId}
                    onChange={(e) => setSelectedMangaId(e.target.value)}
                  >
                    {mangas.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.inputGroup}>
                  <label className={styles.label}>Bölüm Numarası</label>
                  <input
                    type="number"
                    step="0.1"
                    className={styles.input}
                    placeholder="Örn: 1 veya 1.5"
                    value={chapterNumber}
                    onChange={(e) => setChapterNumber(e.target.value)}
                  />
                </div>

                <div className={styles.inputGroup}>
                  <label className={styles.label}>Bölüm Başlığı</label>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="Örn: İlk Karşılaşma"
                    value={chapterTitle}
                    onChange={(e) => handleChapterTitleChange(e.target.value)}
                  />
                </div>

                <div className={styles.inputGroup}>
                  <label className={styles.label}>Bölüm URL Slug (Benzersiz)</label>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="Örn: cyberpunk-samurai-bolum-1"
                    value={chapterSlug}
                    onChange={(e) => setChapterSlug(e.target.value)}
                  />
                </div>

                <div className={`${styles.inputGroup} ${styles.inputGroupFull}`}>
                  <label className={styles.label}>Resim URL&apos;leri (Her Satıra Bir Sayfa Adresi)</label>
                  <div className={styles.chapterPagesContainer}>
                    <textarea
                      className={styles.textarea}
                      placeholder="/covers/page_template.png&#10;/covers/page_template.png&#10;/covers/page_template.png"
                      value={chapterPages}
                      onChange={(e) => setChapterPages(e.target.value)}
                      style={{ fontFamily: 'monospace', minHeight: '120px' }}
                    />

                    {/* Drag-free Premium Visual Page Reorder & Preview Sorter Grid */}
                    {parsedPages.length > 0 && (
                      <div style={{
                        background: 'rgba(255, 255, 255, 0.02)',
                        border: '1px solid rgba(255, 255, 255, 0.06)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '12px',
                        width: '100%'
                      }}>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '10px', color: 'hsl(var(--text-secondary))' }}>
                          Sayfa Sıralama ve Önizleme ({parsedPages.length} Sayfa)
                        </div>
                        <div style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(88px, 1fr))',
                          gap: '8px',
                          maxHeight: '260px',
                          overflowY: 'auto',
                          paddingRight: '4px'
                        }}>
                          {parsedPages.map((pageUrl, idx) => (
                            <div key={idx} style={{
                              background: 'rgba(255, 255, 255, 0.03)',
                              border: '1px solid rgba(255, 255, 255, 0.06)',
                              borderRadius: '4px',
                              padding: '6px',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: '4px'
                            }}>
                              <img src={pageUrl} alt="" style={{
                                width: '72px',
                                height: '96px',
                                objectFit: 'cover',
                                borderRadius: '2px',
                                background: 'rgba(0,0,0,0.2)'
                              }} />
                              <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'hsl(var(--text-muted))' }}>
                                Sayfa {idx + 1}
                              </span>
                              <div style={{
                                display: 'flex',
                                gap: '2px',
                                width: '100%',
                                justifyContent: 'center',
                              }}>
                                <button
                                  type="button"
                                  onClick={() => movePageUp(idx)}
                                  disabled={idx === 0}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    background: 'rgba(255,255,255,0.04)',
                                    color: '#a3a3a3',
                                    width: '20px',
                                    height: '20px',
                                    borderRadius: '3px',
                                    cursor: 'pointer',
                                    fontSize: '0.65rem',
                                    border: '1px solid rgba(255,255,255,0.08)'
                                  }}
                                  title="Yukarı Taşı"
                                >
                                  ⬆
                                </button>
                                <button
                                  type="button"
                                  onClick={() => movePageDown(idx)}
                                  disabled={idx === parsedPages.length - 1}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    background: 'rgba(255,255,255,0.04)',
                                    color: '#a3a3a3',
                                    width: '20px',
                                    height: '20px',
                                    borderRadius: '3px',
                                    cursor: 'pointer',
                                    fontSize: '0.65rem',
                                    border: '1px solid rgba(255,255,255,0.08)'
                                  }}
                                  title="Aşağı Taşı"
                                >
                                  ⬇
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deletePage(idx)}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    background: 'rgba(239, 68, 68, 0.08)',
                                    color: '#f87171',
                                    width: '20px',
                                    height: '20px',
                                    borderRadius: '3px',
                                    cursor: 'pointer',
                                    fontSize: '0.65rem',
                                    border: '1px solid rgba(239, 68, 68, 0.15)'
                                  }}
                                  title="Sil"
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    <div className={styles.chapterUploadZone}>
                      <label className={styles.multiUploadBtn}>
                        {uploadingPages ? uploadingPages : 'Bölüm Sayfalarını Yükle (Çoklu)'}
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={handlePagesUploadChange}
                          style={{ display: 'none' }}
                          disabled={uploadingPages !== null}
                        />
                      </label>
                      <div className={styles.uploadSpecs}>
                        <strong>Görsel Boyut Sınırlaması:</strong>
                        <span>Bölüm sayfaları için sabit bir boyut sınırlaması yoktur. Sayfalarınız dilediğiniz çözünürlükte olabilir.</span>
                      </div>
                    </div>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', marginTop: '4px' }}>
                    * Boş bırakılırsa varsayılan manga rün/şablon sayfası eklenecektir. Her satıra bir adet geçerli görsel adresi yapıştırın.
                  </span>
                </div>

                <div className={`${styles.inputGroupFull} ${styles.actions}`} style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className={styles.btnSubmit}>
                    Bölüm Yükle
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Add Bulk Chapters Form */}
          {uploadMode === 'bulk' && (
            <div className={styles.formCard}>
              <h2 className={styles.formTitle}>Toplu Bölüm Yükleme Paneli</h2>
              
              {/* Step 1: Select Manga & Paste Area */}
              <div className={styles.bulkImporterArea}>
                <div className={styles.inputGroup} style={{ marginBottom: '16px' }}>
                  <label className={styles.label}>Hedef Manga Seçin</label>
                  <select
                    className={styles.select}
                    value={bulkMangaId}
                    onChange={(e) => setBulkMangaId(e.target.value)}
                  >
                    {mangas.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Premium Folder / Image device uploader area */}
                <div style={{
                  background: 'rgba(139, 92, 246, 0.02)',
                  border: '1px dashed rgba(139, 92, 246, 0.25)',
                  borderRadius: 'var(--radius-md)',
                  padding: '24px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '12px',
                  textAlign: 'center',
                  marginBottom: '20px'
                }}>
                  <div style={{ fontSize: '2.2rem' }}>📁</div>
                  <div>
                    <strong style={{ fontSize: '0.95rem', display: 'block', color: 'hsl(var(--text-primary))', marginBottom: '4px' }}>
                      Cihazdan Klasör Seçerek Toplu Bölüm Yükle
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))', display: 'block', maxWidth: '520px', margin: '0 auto', lineHeight: '1.4' }}>
                      İçerisinde her bölüme ait klasörlerin (Örn: <em>Bölüm 1</em>, <em>Bölüm 2</em>) ve bu klasörlerin içerisinde sayfa görsellerinin bulunduğu ana klasörü seçin. Sistem sayfaları doğal sırayla otomatik dizecektir.
                    </span>
                  </div>
                  
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '6px' }}>
                    <label className={styles.multiUploadBtn} style={{ margin: 0, height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                      Klasör Seçin (Bölümleriyle Birlikte)
                      <input
                        type="file"
                        {...({
                          webkitdirectory: "true",
                          directory: "true",
                          multiple: true
                        } as React.InputHTMLAttributes<HTMLInputElement> & {
                          webkitdirectory?: string;
                          directory?: string;
                        })}
                        onChange={handleDeviceFolderImport}
                        style={{ display: 'none' }}
                      />
                    </label>

                    <label className={styles.uploadBtn} style={{ margin: 0, height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255, 255, 255, 0.04)', cursor: 'pointer' }}>
                      Görsellerle Yeni Bölüm Ekle
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleDirectImagesImport}
                        style={{ display: 'none' }}
                      />
                    </label>
                  </div>
                </div>

                <div className={styles.bulkInstructionsCard}>
                  <strong>Toplu Yapıştırma Formatı Kılavuzu:</strong>
                  <p>Bölümleri hızlıca eklemek için aşağıdaki formatta metni yapıştırıp <strong>Ayrıştır</strong> butonuna basın:</p>
                  <pre className={styles.bulkFormatPre}>
{`[Bölüm Numarası] | [Bölüm Başlığı]
[Görsel URL 1]
[Görsel URL 2]
---
[Bölüm Numarası] | [Bölüm Başlığı]
[Görsel URL 1]
[Görsel URL 2]`}
                  </pre>
                </div>

                <div className={styles.inputGroup} style={{ marginTop: '16px' }}>
                  <label className={styles.label}>Toplu Metin Girişi</label>
                  <textarea
                    className={styles.textarea}
                    placeholder="Örn:&#10;1 | Başlangıç&#10;https://resim.com/b1_s1.jpg&#10;https://resim.com/b1_s2.jpg&#10;---&#10;2 | Yeni Dostlar&#10;https://resim.com/b2_s1.jpg"
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    style={{ minHeight: '180px', fontFamily: 'monospace' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px', flexWrap: 'wrap' }}>
                    <label className={styles.uploadBtn} style={{ margin: 0, height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      Cihazdan Metin Dosyası Yükle (.txt)
                      <input
                        type="file"
                        accept=".txt"
                        onChange={handleTxtFileImport}
                        style={{ display: 'none' }}
                      />
                    </label>

                    <button
                      type="button"
                      className={styles.btnSecondary}
                      onClick={handleBulkTextParse}
                      style={{ padding: '10px 24px', background: 'rgba(139, 92, 246, 0.1)', borderColor: 'hsl(var(--primary))', color: 'hsl(var(--text-primary))' }}
                    >
                      Metni Ayrıştır ve Listeye Ekle
                    </button>
                  </div>
                </div>
              </div>

              {/* Step 2: Interactive Rows List */}
              {bulkChapters.length > 0 && (
                <div className={styles.bulkEditorZone}>
                  <h3 className={styles.bulkSubTitle} style={{ display: 'flex', justifyContent: 'between', alignItems: 'center' }}>
                    <span>Eklenecek Bölüm Listesi ({bulkChapters.length} Bölüm)</span>
                    <button
                      type="button"
                      className={styles.clearBtn}
                      onClick={resetBulkForm}
                      style={{ background: 'none', border: 'none', color: '#f87171', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      Listeyi Temizle
                    </button>
                  </h3>

                  <div className={styles.bulkChaptersGrid}>
                    {bulkChapters.map((ch, idx) => (
                      <div key={ch.id} className={styles.bulkChapterCard}>
                        <div className={styles.bulkCardHeader} onClick={() => handleToggleBulkChapterExpand(ch.id)}>
                          <div className={styles.bulkCardSummary}>
                            <span className={styles.bulkIndexBadge}>#{idx + 1}</span>
                            <span className={styles.bulkHeaderNum}>Bölüm {ch.chapterNumber}</span>
                            <span className={styles.bulkHeaderTitle}>- {ch.title}</span>
                            <span className={styles.bulkPagesBadge} style={ch.localFiles && ch.localFiles.length > 0 ? { background: 'rgba(139, 92, 246, 0.15)', borderColor: 'rgba(139, 92, 246, 0.3)', color: 'hsl(var(--primary))' } : {}}>
                              {ch.localFiles && ch.localFiles.length > 0
                                ? `${ch.localFiles.length} Yerel Görsel (Bekliyor)`
                                : `${ch.pages.split('\n').filter(Boolean).length} Sayfa`}
                            </span>
                          </div>
                          <div className={styles.bulkCardControls}>
                            {ch.uploadProgress && (
                              <span style={{ fontSize: '0.78rem', color: 'hsl(var(--secondary))', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
                                <span className={styles.spinner} style={{ width: '12px', height: '12px' }} />
                                {ch.uploadProgress}
                              </span>
                            )}
                            <span className={styles.expandChevron}>
                              {ch.isExpanded ? '▲ Detayları Kapat' : '▼ Detayları Aç'}
                            </span>
                            <button
                              type="button"
                              className={styles.bulkRowDeleteBtn}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveBulkChapter(ch.id);
                              }}
                              title="Bölümü Çıkar"
                            >
                              ✕
                            </button>
                          </div>
                        </div>

                        {ch.isExpanded && (
                          <div className={styles.bulkCardBody}>
                            <div className={styles.bulkInputsGrid}>
                              <div className={styles.inputGroup}>
                                <label className={styles.label}>Bölüm Numarası</label>
                                <input
                                  type="number"
                                  step="0.1"
                                  className={styles.input}
                                  value={ch.chapterNumber}
                                  onChange={(e) => handleBulkChapterChange(ch.id, 'chapterNumber', e.target.value)}
                                />
                              </div>

                              <div className={styles.inputGroup}>
                                <label className={styles.label}>Bölüm Başlığı</label>
                                <input
                                  type="text"
                                  className={styles.input}
                                  value={ch.title}
                                  onChange={(e) => handleBulkChapterChange(ch.id, 'title', e.target.value)}
                                />
                              </div>

                              <div className={styles.inputGroup} style={{ gridColumn: 'span 2' }}>
                                <label className={styles.label}>Bölüm URL Slug</label>
                                <input
                                  type="text"
                                  className={styles.input}
                                  value={ch.slug}
                                  onChange={(e) => handleBulkChapterChange(ch.id, 'slug', e.target.value)}
                                />
                              </div>

                              <div className={styles.inputGroup} style={{ gridColumn: 'span 2' }}>
                                {ch.localFiles && ch.localFiles.length > 0 && (
                                  <div style={{
                                    background: 'rgba(255, 255, 255, 0.02)',
                                    border: '1px solid rgba(255, 255, 255, 0.06)',
                                    borderRadius: 'var(--radius-sm)',
                                    padding: '12px',
                                    marginBottom: '12px',
                                    width: '100%'
                                  }}>
                                    <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '8px', color: 'hsl(var(--text-secondary))', display: 'flex', justifyContent: 'space-between' }}>
                                      <span>Cihazdan Yüklenecek Dosyalar ({ch.localFiles.length} Görsel)</span>
                                      <span style={{ color: 'hsl(var(--primary))', fontSize: '0.72rem' }}>Buluta Yükleme Aşamasında Gönderilecek</span>
                                    </div>
                                    <div style={{
                                      display: 'flex',
                                      flexWrap: 'wrap',
                                      gap: '6px',
                                      maxHeight: '150px',
                                      overflowY: 'auto',
                                      paddingRight: '4px'
                                    }}>
                                      {ch.localFiles.map((file, idx) => (
                                        <div key={idx} style={{
                                          background: 'rgba(255, 255, 255, 0.03)',
                                          border: '1px solid rgba(255, 255, 255, 0.05)',
                                          borderRadius: '4px',
                                          padding: '4px 8px',
                                          fontSize: '0.72rem',
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: '6px',
                                          color: 'hsl(var(--text-muted))'
                                        }}>
                                          <span style={{ fontWeight: 700, color: 'hsl(var(--primary))' }}>{idx + 1}</span>
                                          <span>{file.name}</span>
                                          <span style={{ fontSize: '0.65rem', opacity: 0.6 }}>({(file.size / 1024).toFixed(0)} KB)</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                <label className={styles.label}>Görsel URL&apos;leri (Her Satıra Bir Sayfa)</label>
                                <textarea
                                  className={styles.textarea}
                                  value={ch.pages}
                                  onChange={(e) => handleBulkChapterChange(ch.id, 'pages', e.target.value)}
                                  placeholder="Görsel adreslerini yapıştırın..."
                                  style={{ minHeight: '100px', fontFamily: 'monospace', fontSize: '0.8rem', marginBottom: '8px' }}
                                />

                                <div className={styles.chapterUploadZone} style={{ padding: '10px 14px' }}>
                                  <label className={styles.multiUploadBtn} style={{ height: '36px', padding: '0 16px', fontSize: '0.8rem', margin: 0 }}>
                                    {bulkUploadingPagesMap[ch.id] ? bulkUploadingPagesMap[ch.id] : 'Cihazdan Görsel Yükle (Çoklu)'}
                                    <input
                                      type="file"
                                      multiple
                                      accept="image/*"
                                      onChange={(e) => handleBulkPagesUploadChange(ch.id, e)}
                                      style={{ display: 'none' }}
                                      disabled={bulkUploadingPagesMap[ch.id] !== undefined && bulkUploadingPagesMap[ch.id] !== null}
                                    />
                                  </label>
                                  <div className={styles.uploadSpecs} style={{ minWidth: '150px' }}>
                                    <span style={{ fontSize: '0.7rem' }}>Cihazınızdaki görselleri seçerek doğrudan bu bölüme yükleyin.</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className={styles.bulkActionsRow}>
                    <button
                      type="button"
                      className={styles.btnSecondary}
                      onClick={handleAddEmptyBulkRow}
                      style={{ padding: '10px 20px', alignSelf: 'flex-start', background: 'rgba(255, 255, 255, 0.02)' }}
                    >
                      + Yeni Boş Bölüm Ekle
                    </button>
                    
                    <button
                      type="button"
                      className={styles.btnSubmit}
                      onClick={handleBulkSubmit}
                      disabled={isBulkUploading}
                      style={{ padding: '12px 36px', minWidth: '160px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                    >
                      {isBulkUploading ? (
                        <>
                          <span className={styles.spinner} />
                          Yükleniyor...
                        </>
                      ) : (
                        'Tüm Bölümleri Yükle'
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SEO SETTINGS */}
      {activeTab === 'seo' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          <div className={styles.formCard}>
            <h2 className={styles.formTitle}>Arama Motoru Optimizasyonu (SEO) Ayarları</h2>
            <p style={{ color: 'hsl(var(--text-secondary))', marginBottom: '20px', fontSize: '0.9rem', lineHeight: '1.5' }}>
              Sitenizin Google ve diğer arama motorlarında nasıl indeksleneceğini buradan yönetebilirsiniz. Yapılan değişiklikler anında site haritası ve tüm sayfa meta başlıklarında güncellenecektir.
            </p>
            
            <form className={styles.formGrid} onSubmit={handleSeoSubmit}>
              <div className={styles.inputGroup}>
                <label className={styles.label}>Global Site Başlığı</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="Örn: MangaRead"
                  value={siteTitle}
                  onChange={(e) => setSiteTitle(e.target.value)}
                />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.label}>Başlık Şablonu (Title Template)</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="Örn: %s - MangaRead"
                  value={titleTemplate}
                  onChange={(e) => setTitleTemplate(e.target.value)}
                />
                <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', marginTop: '4px' }}>
                  * `%s` işareti otomatik olarak okunulan manganın veya bölümün adı ile yer değiştirecektir.
                </span>
              </div>

              <div className={`${styles.inputGroup} ${styles.inputGroupFull}`}>
                <label className={styles.label}>Google Search Console Doğrulama Kodu</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="google-site-verification token adresi..."
                  value={googleVerification}
                  onChange={(e) => setGoogleVerification(e.target.value)}
                />
                <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', marginTop: '4px' }}>
                  * Google Arama Konsolunu doğrulamak için `google-site-verification` etiketinin content değerini buraya yapıştırın.
                </span>
              </div>

              <div className={`${styles.inputGroup} ${styles.inputGroupFull}`}>
                <label className={styles.label}>Global Anahtar Kelimeler (Virgülle Ayırın)</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="manga oku, türkçe manga, çizgi roman oku..."
                  value={siteKeywords}
                  onChange={(e) => setSiteKeywords(e.target.value)}
                />
              </div>

              <div className={`${styles.inputGroup} ${styles.inputGroupFull}`}>
                <label className={styles.label}>Site Açıklaması (Meta Description)</label>
                <textarea
                  className={styles.textarea}
                  placeholder="En popüler mangaları, webtoonları yüksek kaliteli Türkçe çevirilerle oku..."
                  value={siteDescription}
                  onChange={(e) => setSiteDescription(e.target.value)}
                  style={{ minHeight: '100px' }}
                />
              </div>

              <div className={`${styles.inputGroupFull} ${styles.actions}`} style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className={styles.btnSubmit}>
                  SEO Ayarlarını Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 5: ANNOUNCEMENTS MANAGEMENT */}
      {activeTab === 'announcements' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {/* Create Announcement Form */}
          <div className={styles.formCard}>
            <h2 className={styles.formTitle}>Yeni Duyuru Oluştur</h2>
            
            <form className={styles.formGrid} onSubmit={handleAnnouncementSubmit}>
              <div className={styles.inputGroup}>
                <label className={styles.label}>Duyuru Başlığı</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Yeni Bölümler Çok Yakında!"
                  className={styles.input}
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                />
              </div>

              <div className={styles.inputGroup} style={{ display: 'flex', alignItems: 'center', height: '100%', paddingTop: '32px' }}>
                <label className={styles.checkboxLabel} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={annIsActive}
                    onChange={(e) => setAnnIsActive(e.target.checked)}
                    style={{ width: '16px', height: '16px' }}
                  />
                  <strong>Hemen Yayına Al</strong>
                </label>
              </div>

              <div className={`${styles.inputGroup} ${styles.inputGroupFull}`}>
                <label className={styles.label}>Duyuru İçeriği</label>
                <textarea
                  required
                  placeholder="Duyuru detaylarını buraya yazın..."
                  className={styles.textarea}
                  value={annContent}
                  onChange={(e) => setAnnContent(e.target.value)}
                  style={{ minHeight: '120px' }}
                />
              </div>

              <div className={`${styles.inputGroupFull} ${styles.actions}`} style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className={styles.btnSubmit}>
                  Duyuruyu Yayınla
                </button>
              </div>
            </form>
          </div>

          {/* List Announcements */}
          <div className={styles.formCard}>
            <h2 className={styles.formTitle}>Aktif Duyurular Listesi ({announcements.length})</h2>
            
            <div className={styles.announcementsListContainer}>
              {announcements.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'hsl(var(--text-muted))', padding: '40px 0' }}>
                  Henüz duyuru oluşturulmamış.
                </div>
              ) : (
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th className={styles.th}>Başlık</th>
                      <th className={styles.th}>İçerik</th>
                      <th className={styles.th}>Tarih</th>
                      <th className={styles.th}>Durum</th>
                      <th className={styles.th} style={{ textAlign: 'right' }}>İşlemler</th>
                    </tr>
                  </thead>
                  <tbody>
                    {announcements.map((ann) => (
                      <tr key={ann.id} className={styles.tr}>
                        <td className={styles.td} style={{ fontWeight: 700, color: '#fff' }}>{ann.title}</td>
                        <td className={styles.td} style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))', maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={ann.content}>
                          {ann.content}
                        </td>
                        <td className={styles.td}>{new Date(ann.createdAt).toLocaleDateString('tr-TR')}</td>
                        <td className={styles.td}>
                          <span className={`status-badge ${ann.isActive ? 'ongoing' : 'completed'}`} style={{ textTransform: 'none' }}>
                            {ann.isActive ? 'Yayında' : 'Taslak'}
                          </span>
                        </td>
                        <td className={styles.td} style={{ textAlign: 'right' }}>
                          <button
                            onClick={() => handleAnnouncementDelete(ann.id)}
                            className={styles.deleteBtn}
                            title="Duyuruyu Sil"
                            style={{
                              background: 'rgba(239, 68, 68, 0.1)',
                              border: '1px solid rgba(239, 68, 68, 0.3)',
                              color: '#ef4444',
                              padding: '6px 12px',
                              borderRadius: 'var(--radius-sm)',
                              cursor: 'pointer',
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              transition: 'all 0.2s'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = '#ef4444';
                              e.currentTarget.style.color = '#fff';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
                              e.currentTarget.style.color = '#ef4444';
                            }}
                          >
                            Sil
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import React, { useState, useEffect } from 'react';
import { MessageSquare, Trash2, Send, Edit, X, Check } from 'lucide-react';
import styles from './CommentSection.module.css';

interface CommentUser {
  id: string;
  username: string;
  avatar: string;
  role: string;
}

interface Comment {
  id: string;
  content: string;
  userId: string;
  mangaId: string;
  chapterId: string | null;
  createdAt: string;
  updatedAt: string;
  user: CommentUser;
}

interface UserSession {
  id: string;
  username: string;
  role: string;
}

interface CommentSectionProps {
  mangaId: string;
  chapterId?: string; // Optional for chapter-specific comments
  chapterTitle?: string;
}

export default function CommentSection({
  mangaId,
  chapterId,
  chapterTitle,
}: CommentSectionProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [content, setContent] = useState('');
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Editing comment states
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [updating, setUpdating] = useState(false);

  const handleStartEdit = (comment: Comment) => {
    setEditingCommentId(comment.id);
    setEditContent(comment.content);
  };

  const handleCancelEdit = () => {
    setEditingCommentId(null);
    setEditContent('');
  };

  const handleUpdate = async (e: React.FormEvent, commentId: string) => {
    e.preventDefault();
    if (!editContent.trim()) return;

    setUpdating(true);
    setError('');

    try {
      const res = await fetch('/api/comments', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commentId,
          content: editContent.trim(),
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setComments(comments.map((c) => c.id === commentId ? { ...c, content: data.comment.content, updatedAt: data.comment.updatedAt } : c));
        setEditingCommentId(null);
        setEditContent('');
      } else {
        setError(data.error || 'Yorum güncellenemedi.');
      }
    } catch (err) {
      setError('Yorum güncellenirken ağ hatası oluştu.');
    } finally {
      setUpdating(false);
    }
  };

  // Fetch current user session
  const fetchSession = async () => {
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      setCurrentUser(data.user);
    } catch (e) {
      setCurrentUser(null);
    }
  };

  // Fetch comments matching scope
  const fetchComments = async () => {
    setLoading(true);
    setError('');
    try {
      const url = `/api/comments?mangaId=${mangaId}${chapterId ? `&chapterId=${chapterId}` : ''}`;
      const res = await fetch(url);
      const data = await res.json();
      if (res.ok && Array.isArray(data.comments)) {
        setComments(data.comments);
      } else {
        setError(data.error || 'Yorumlar yüklenirken bir sorun oluştu.');
      }
    } catch (err) {
      setError('Yorumlar yüklenirken ağ hatası oluştu.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSession();
    fetchComments();

    const handleAuthChange = () => {
      fetchSession();
      fetchComments();
    };

    window.addEventListener('auth-change', handleAuthChange);
    return () => {
      window.removeEventListener('auth-change', handleAuthChange);
    };
  }, [mangaId, chapterId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content,
          mangaId,
          chapterId: chapterId || null,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setComments([data.comment, ...comments]);
        setContent('');
      } else {
        setError(data.error || 'Yorum gönderilemedi.');
      }
    } catch (err) {
      setError('Yorum gönderilirken ağ hatası oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!confirm('Yorumunuzu silmek istediğinize emin misiniz?')) return;

    try {
      const res = await fetch(`/api/comments?commentId=${commentId}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        setComments(comments.filter((c) => c.id !== commentId));
      } else {
        const data = await res.json();
        alert(data.error || 'Yorum silinemedi.');
      }
    } catch (err) {
      alert('Yorum silinirken bir ağ hatası oluştu.');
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

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 6000);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Az önce';
    if (diffMins < 60) return `${diffMins} dakika önce`;
    if (diffHours < 24) return `${diffHours} saat önce`;
    if (diffDays < 7) return `${diffDays} gün önce`;

    return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const triggerLogin = () => {
    window.dispatchEvent(new CustomEvent('open-auth', { detail: { tab: 'login' } }));
  };

  return (
    <section className={styles.container}>
      <div className={styles.sectionHeader}>
        <div className={styles.titleGroup}>
          <MessageSquare size={22} className={styles.titleIcon} />
          <h2 className={styles.sectionTitle}>
            Yorumlar <span className={styles.countBadge}>{comments.length}</span>
          </h2>
        </div>
        {chapterTitle && (
          <span className={styles.subtitle}>📍 {chapterTitle} Bölümü</span>
        )}
      </div>

      {error && <div className={styles.errorBox}>{error}</div>}

      {/* Input Section */}
      <div className={styles.editorArea}>
        {currentUser ? (
          <form onSubmit={handleSubmit} className={styles.form}>
            <textarea
              required
              rows={3}
              placeholder="Fikirlerini toplulukla paylaş..."
              className={styles.textarea}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={1000}
            />
            <div className={styles.formFooter}>
              <span className={styles.charCounter}>{content.length}/1000</span>
              <button
                type="submit"
                disabled={submitting || !content.trim()}
                className={styles.submitBtn}
              >
                {submitting ? (
                  <span className={styles.spinner} />
                ) : (
                  <>
                    <span>Gönder</span>
                    <Send size={14} />
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className={styles.guestPrompt}>
            <p>Tartışmaya katılmak ve fikrini belirtmek ister misin?</p>
            <button className={styles.authBtn} onClick={triggerLogin}>
              Yorum Yapmak İçin Giriş Yap
            </button>
          </div>
        )}
      </div>

      {/* Feed list */}
      {loading ? (
        <div className={styles.loadingContainer}>
          <div className={styles.feedSpinner} />
          <span>Yorumlar yükleniyor...</span>
        </div>
      ) : comments.length > 0 ? (
        <div className={styles.commentList}>
          {comments.map((comment) => {
            const isAuthor = currentUser?.id === comment.userId;
            const isAdmin = currentUser?.role === 'ADMIN';
            return (
              <div key={comment.id} className={styles.commentCard}>
                <div className={styles.cardHeader}>
                  <div className={styles.authorInfo}>
                    <div
                      className={styles.avatar}
                      style={getAvatarStyle(comment.user.avatar)}
                    >
                      {comment.user.username.substring(0, 2)}
                    </div>
                    <div className={styles.nameMeta}>
                      <span className={styles.username}>{comment.user.username}</span>
                      <span className={styles.badgeRow}>
                        {comment.user.role === 'ADMIN' && (
                          <span className={styles.adminBadge}>Admin</span>
                        )}
                        <span className={styles.timestamp}>
                          {formatDate(comment.createdAt)}
                        </span>
                      </span>
                    </div>
                  </div>

                  {(isAuthor || isAdmin) && (
                    <div className={styles.actionGroup}>
                      {isAuthor && !editingCommentId && (
                        <button
                          className={styles.editBtn}
                          onClick={() => handleStartEdit(comment)}
                          title="Yorumu Düzenle"
                        >
                          <Edit size={16} />
                        </button>
                      )}
                      <button
                        className={styles.deleteBtn}
                        onClick={() => handleDelete(comment.id)}
                        title="Yorumu Sil"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </div>
                {editingCommentId === comment.id ? (
                  <form onSubmit={(e) => handleUpdate(e, comment.id)} className={styles.editForm}>
                    <textarea
                      required
                      rows={2}
                      className={styles.editTextarea}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      maxLength={1000}
                    />
                    <div className={styles.editFormFooter}>
                      <span className={styles.charCounter}>{editContent.length}/1000</span>
                      <div className={styles.editActions}>
                        <button
                          type="button"
                          onClick={handleCancelEdit}
                          className={styles.cancelBtn}
                          disabled={updating}
                        >
                          <X size={14} />
                          <span>İptal</span>
                        </button>
                        <button
                          type="submit"
                          className={styles.saveBtn}
                          disabled={updating || !editContent.trim()}
                        >
                          {updating ? (
                            <span className={styles.spinner} />
                          ) : (
                            <>
                              <Check size={14} />
                              <span>Kaydet</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <div className={styles.contentBody}>
                    {comment.content}
                    {comment.createdAt !== comment.updatedAt && (
                      <span className={styles.editedBadge} title="Düzenlendi">(düzenlendi)</span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className={styles.emptyFeed}>
          <MessageSquare size={48} className={styles.emptyIcon} />
          <p>Henüz yorum yapılmamış. İlk yorumu sen yap!</p>
        </div>
      )}
    </section>
  );
}

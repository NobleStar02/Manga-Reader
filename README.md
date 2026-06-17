# 🌌 Manga-Reader

Modern teknolojilerle (Next.js, Prisma, SQLite, Tailwind CSS) inşa edilmiş, kullanıcı dostu arayüze ve zengin özelleştirme seçeneklerine sahip tam donanımlı bir Türkçe Manga / Webtoon okuma platformu.

---

## 🚀 Öne Çıkan Özellikler

*   **Gelişmiş Manga Okuyucu:**
    *   **Çoklu Mod Desteği:** Dikey kaydırma (Scroll) veya sayfa sayfa (Paging) okuma düzenleri.
    *   **Genişlik Seçenekleri:** Dar, Orta, Geniş ve Tam Ekran okuyucu düzeni seçenekleri.
    *   **Tema Desteği:** Dark, OLED (Siyah), Sepya ve Light temaları ile göz dostu okuma deneyimi.
    *   **Otomatik Geçiş (Auto Next):** Bölüm bittiğinde otomatik olarak bir sonraki bölüme geçiş yapabilme.
*   **Kişiselleştirilmiş Kütüphane & Geçmiş:**
    *   Kullanıcıların kaldığı bölümleri ve sayfaları otomatik kaydeden **Okuma Geçmişi**.
    *   Yer imlerine (Bookmarks) ekleyerek kendi kütüphaneni oluşturma seçeneği.
    *   Kullanıcı bazlı favori türler ve okuma tercihlerinin profil modelinde saklanması.
*   **Sosyal Etkileşim:**
    *   Manga ve bölümlere özel yorum sistemi.
    *   1-5 yıldız arası puanlama (Rating) mekanizması.
*   **Gelişmiş Yönetici (Admin) Paneli:**
    *   Manga ve Bölüm ekleme/düzenleme/silme.
    *   Toplu bölüm (Bulk) yükleme altyapısı.
    *   Sistem duyuruları (Announcements) ekleme ve yönetme.
    *   **Dinamik SEO Yönetimi:** Site başlığı, anahtar kelimeler ve Google Verification kodlarını kod değiştirmeden panelden güncelleme.

---

## 🛠️ Teknoloji Yığını (Tech Stack)

*   **Framework:** [Next.js 16.2.6 (App Router)](https://nextjs.org) (React 19 & TypeScript)
*   **Stil Kütüphanesi:** [Tailwind CSS v4](https://tailwindcss.com) (Modern CSS değişkenleri ve optimize edilmiş yapı)
*   **Veritabanı ve ORM:** [Prisma ORM](https://www.prisma.io) ve hızlı veri erişimi için [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) adaptörü.
*   **İkonlar:** [Lucide React](https://lucide.dev)

---

## 📂 Veritabanı Modelleri (Schema)

Prisma üzerinde tasarlanan veri yapısı ilişkisel bir SQLite mimarisine dayanmaktadır:

| Model | Açıklama | Anahtar Alanlar |
| :--- | :--- | :--- |
| **Manga** | Manga detayları, yazar, çizer, durum, puan ve kapak resimleri. | `id`, `slug` (Unique) |
| **Chapter** | Mangaya bağlı bölümler ve JSON formatında saklanan sayfa URL'leri. | `id`, `mangaId` (Foreign Key), `slug` (Unique) |
| **User** | Kullanıcı hesapları, şifre hashleri, roller (`USER`, `ADMIN`) ve okuyucu tercihleri. | `id`, `username` (Unique), `email` (Unique) |
| **Comment** | Manga ve bölümlere yapılan yorumlar. | `id`, `userId`, `mangaId`, `chapterId` |
| **ReadingProgress**| Kullanıcının hangi mangada hangi bölümde kaldığını tutan ilerleme tablosu. | `userId` + `mangaId` (Composite Unique) |
| **Bookmark** | Kütüphaneye eklenen favori mangalar. | `userId` + `mangaId` (Composite Unique) |
| **Rating** | Mangaya verilen puanlar (1-5 yıldız arası). | `userId` + `mangaId` (Composite Unique) |
| **SeoSetting** | Dinamik SEO ayarlarını veritabanında tutan tek satırlık konfigürasyon. | `id` (Varsayılan: `"global"`) |
| **Announcement** | Ana sayfada kullanıcılara gösterilen duyurular. | `id`, `isActive` |

---

## ⚙️ Kurulum ve Çalıştırma

### 1. Bağımlılıkları Yükleyin
```bash
npm install
```

### 2. Veritabanını Yapılandırın ve Seed Verilerini Ekleyin
Proje yerel geliştirme için SQLite kullanmaktadır. Veritabanı dosyasını oluşturmak, şemayı yüklemek ve örnek mangaları eklemek için:
```bash
npx prisma db push
node prisma/seed.js
```
*`prisma/seed.js` çalıştırıldığında platforma 3 örnek manga (Cyberpunk Samurai, Chronicles of the Void, Academy of Runes) ve bunlara ait bölümler eklenir.*

### 3. Geliştirme Sunucusunu Başlatın
```bash
npm run dev
```
Uygulamayı tarayıcınızda [http://localhost:3000](http://localhost:3000) adresinden görüntüleyebilirsiniz.

---

## 💡 Teknik İpuçları ve Kullanım Tüyoları

### 🔑 1. Yönetici (Admin) Rolü Kazanma
Kendi oluşturduğunuz hesabı yönetici yapmak için veritabanında rolü `ADMIN` olarak güncellemeniz gerekir. Proje içinde bunu hızlıca yapmak için hazır bir script bulunmaktadır:
1. Web sitesinden `Noble` kullanıcı adıyla bir hesap oluşturun.
2. Terminalinizde şu komutu çalıştırarak bu kullanıcıyı anında yöneticiye yükseltin:
   ```bash
   node prisma/promote_noble.js
   ```
3. Hesabınız artık `ADMIN` yetkisine sahip olacak ve `/admin` paneline erişebileceksiniz.

### 🚄 2. SQLite ve `better-sqlite3` Adaptörü
Next.js API rotalarında veritabanı işlemlerinin maksimum hızda çalışması için standart SQLite sürücüsü yerine `@prisma/adapter-better-sqlite3` entegre edilmiştir. Bu sayede:
*   Okuma ve yazma işlemlerinde bloklama minimuma indirilir.
*   Yerel geliştirme ortamlarında ve tek sunuculu dağıtımlarda neredeyse bellek içi (in-memory) veritabanı hızına ulaşılır.

### 📝 3. Bölüm Sayfalarının JSON Olarak Saklanması
Manga sayfaları veritabanında tek tek satır olarak tutulmak yerine `Chapter` tablosunda `pages` sütunu altında **JSON String** formatında saklanır. 
*   **Örnek Veri:** `["/covers/page_template.png", "/covers/page_template.png"]`
*   **Tüyo:** API üzerinden veri çekerken veya kaydederken `JSON.parse()` ve `JSON.stringify()` süreçleri otomatik yürütülür. Bu yapı, binlerce manga sayfasının veritabanında satır şişkinliği yaratmasını engeller ve sorgu performansını artırır.

### 🔍 4. Dinamik SEO Yönetimi
`SeoSetting` tablosu sayesinde projenin arama motoru optimizasyonu (SEO) tamamen dinamiktir.
*   Yönetici panelinden site başlığı (`siteTitle`), açıklaması (`siteDescription`) veya anahtar kelimeleri (`siteKeywords`) güncellendiğinde, Next.js metadata API'leri bu bilgiyi veritabanından anlık çeker.
*   Böylece SEO ayarlarında değişiklik yapmak için projeyi yeniden derleyip (build) dağıtmak (deploy) gerekmez; değişiklikler Google botlarına anında yansır.

### 🔋 5. OLED Karanlık Modu
Göz sağlığı ve özellikle mobil cihazlarda pil tasarrufu sağlamak için geliştirilen OLED teması, klasik koyu temalardaki gri tonlar yerine tam siyah `#000000` renk kodlarını kullanır. Kullanıcılar okuyucu ayarlarından bu temayı seçtiğinde OLED ekranlı cihazlarda pikseller kapanarak güç tüketimini ciddi oranda azaltır.

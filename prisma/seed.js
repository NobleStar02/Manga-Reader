/* eslint-disable @typescript-eslint/no-var-requires, @typescript-eslint/no-require-imports */
const { PrismaClient } = require('@prisma/client');
const { PrismaBetterSqlite3 } = require('@prisma/adapter-better-sqlite3');

const adapter = new PrismaBetterSqlite3({ 
  url: "file:./dev.db" 
});
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Clearing database...');
  await prisma.chapter.deleteMany({});
  await prisma.manga.deleteMany({});

  console.log('Seeding mangas...');

  const manga1 = await prisma.manga.create({
    data: {
      title: 'Cyberpunk Samurai',
      alternativeTitle: 'Siber Samuray',
      slug: 'cyberpunk-samurai',
      description: 'Yıl 2099. Neo-Tokyo sokakları yağmurlu ve karanlıktır. Şirketlerin hüküm sürdüğü bu gelecekte, geçmişin onur kodunu taşıyan son bir sibernetik samuray, yozlaşmış sisteme karşı tek başına savaş açar. Elindeki neon pembe katana sadece çeliği değil, dijital dünyayı da kesebilmektedir.',
      coverUrl: '/covers/cyberpunk_samurai.png',
      bannerUrl: '/covers/cyberpunk_samurai.png',
      author: 'Kenshin Takahashi',
      artist: 'Yukihiro Sato',
      status: 'Ongoing',
      views: 12450,
      rating: 4.8,
      tags: 'Aksiyon, Bilim Kurgu, Cyberpunk, Samuray',
    }
  });

  const manga2 = await prisma.manga.create({
    data: {
      title: 'Chronicles of the Void',
      alternativeTitle: 'Boşluğun Günlükleri',
      slug: 'chronicles-of-the-void',
      description: 'Yıldızlar arasındaki karanlık geçitler açıldığında, evrenin en büyük gizemleri de gün yüzüne çıktı. Genç bir araştırmacı büyücü, elindeki antik kristal anahtarla kozmik kapıları aralar. Ancak boşluğun derinliklerinde uyuyan kadim varlıklar, onun uyanışını beklemektedir.',
      coverUrl: '/covers/chronicles_of_void.png',
      bannerUrl: '/covers/chronicles_of_void.png',
      author: 'Evelyn Vane',
      artist: 'Alistair Crowley',
      status: 'Ongoing',
      views: 8900,
      rating: 4.6,
      tags: 'Macera, Fantastik, Gizem, Uzay',
    }
  });

  const manga3 = await prisma.manga.create({
    data: {
      title: 'Academy of Runes',
      alternativeTitle: 'Rün Akademisi',
      slug: 'academy-of-runes',
      description: 'Sıradan bir lise öğrencisi olan Selina, tesadüfen okul kütüphanesinin gizli bir bölmesinde uçan rün parşömenlerini serbest bırakır. Artık rünlerin koruyucusu olmak zorundadır. Ancak sihirli rünler okul hayatını kolaylaştırmak yerine komik ve karmaşık durumlara yol açacaktır!',
      coverUrl: '/covers/academy_of_runes.png',
      bannerUrl: '/covers/academy_of_runes.png',
      author: 'Mari Tanaka',
      artist: 'Haru Ichikawa',
      status: 'Completed',
      views: 15300,
      rating: 4.9,
      tags: 'Yaşamdan Kesitler, Sihir, Komedi, Okul',
    }
  });

  console.log('Seeding chapters...');

  const pagesArray = JSON.stringify([
    '/covers/page_template.png',
    '/covers/page_template.png',
    '/covers/page_template.png',
    '/covers/page_template.png',
    '/covers/page_template.png',
    '/covers/page_template.png',
  ]);

  // Cyberpunk Samurai Chapters
  await prisma.chapter.create({
    data: {
      mangaId: manga1.id,
      chapterNumber: 1,
      title: 'Neon Yağmuru Altında',
      slug: 'cyberpunk-samurai-bolum-1',
      pages: pagesArray,
      views: 5200,
    }
  });

  await prisma.chapter.create({
    data: {
      mangaId: manga1.id,
      chapterNumber: 2,
      title: 'Şirket Ağına Sızış',
      slug: 'cyberpunk-samurai-bolum-2',
      pages: pagesArray,
      views: 4100,
    }
  });

  await prisma.chapter.create({
    data: {
      mangaId: manga1.id,
      chapterNumber: 3,
      title: 'Çift Yüzlü Kılıç',
      slug: 'cyberpunk-samurai-bolum-3',
      pages: pagesArray,
      views: 3150,
    }
  });

  // Chronicles of the Void Chapters
  await prisma.chapter.create({
    data: {
      mangaId: manga2.id,
      chapterNumber: 1,
      title: 'Kristal Anahtar',
      slug: 'chronicles-of-the-void-bolum-1',
      pages: pagesArray,
      views: 3800,
    }
  });

  await prisma.chapter.create({
    data: {
      mangaId: manga2.id,
      chapterNumber: 2,
      title: 'Kozmik Girdap',
      slug: 'chronicles-of-the-void-bolum-2',
      pages: pagesArray,
      views: 2900,
    }
  });

  // Academy of Runes Chapters
  await prisma.chapter.create({
    data: {
      mangaId: manga3.id,
      chapterNumber: 1,
      title: 'Kütüphanedeki Sır',
      slug: 'academy-of-runes-bolum-1',
      pages: pagesArray,
      views: 6100,
    }
  });

  await prisma.chapter.create({
    data: {
      mangaId: manga3.id,
      chapterNumber: 2,
      title: 'Uçan Parşömenler',
      slug: 'academy-of-runes-bolum-2',
      pages: pagesArray,
      views: 5400,
    }
  });

  await prisma.chapter.create({
    data: {
      mangaId: manga3.id,
      chapterNumber: 3,
      title: 'Sihirli Sınav',
      slug: 'academy-of-runes-bolum-3',
      pages: pagesArray,
      views: 3800,
    }
  });

  console.log('Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

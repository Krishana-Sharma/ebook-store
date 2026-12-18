import { PrismaClient, BookFormat } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // ─── Roles ─────────────────────────────────────────────────────────────────
  const roles = await Promise.all([
    prisma.role.upsert({ where: { name: 'GUEST' }, create: { name: 'GUEST' }, update: {} }),
    prisma.role.upsert({ where: { name: 'USER' }, create: { name: 'USER' }, update: {} }),
    prisma.role.upsert({ where: { name: 'ADMIN' }, create: { name: 'ADMIN' }, update: {} }),
  ]);
  const [, userRole, adminRole] = roles;
  console.log('✅ Roles created');

  // ─── Users ─────────────────────────────────────────────────────────────────
  const adminHash = await bcrypt.hash('Admin@123456', 12);
  const userHash = await bcrypt.hash('User@123456', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@bookverse.app' },
    create: {
      email: 'admin@bookverse.app',
      passwordHash: adminHash,
      firstName: 'Admin',
      lastName: 'User',
      status: 'ACTIVE',
      roles: { create: { roleId: adminRole.id } },
    },
    update: {},
  });

  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@bookverse.app' },
    create: {
      email: 'demo@bookverse.app',
      passwordHash: userHash,
      firstName: 'Priya',
      lastName: 'Sharma',
      phone: '+91-9876543210',
      status: 'ACTIVE',
      roles: { create: { roleId: userRole.id } },
    },
    update: {},
  });

  await Promise.all([
    prisma.cart.upsert({ where: { userId: admin.id }, create: { userId: admin.id }, update: {} }),
    prisma.cart.upsert({ where: { userId: demoUser.id }, create: { userId: demoUser.id }, update: {} }),
    prisma.wishlist.upsert({ where: { userId: admin.id }, create: { userId: admin.id }, update: {} }),
    prisma.wishlist.upsert({ where: { userId: demoUser.id }, create: { userId: demoUser.id }, update: {} }),
    prisma.giftPointAccount.upsert({
      where: { userId: demoUser.id },
      create: { userId: demoUser.id, balance: 2500 },
      update: {},
    }),
    prisma.giftPointAccount.upsert({
      where: { userId: admin.id },
      create: { userId: admin.id, balance: 0 },
      update: {},
    }),
  ]);
  console.log('✅ Users created (admin@bookverse.app / Admin@123456, demo@bookverse.app / User@123456)');

  // ─── Categories ─────────────────────────────────────────────────────────────
  const categoryData = [
    { name: 'Romance', slug: 'romance', description: 'Love stories and romantic fiction', sortOrder: 1 },
    { name: 'Mystery', slug: 'mystery', description: 'Whodunit and crime fiction', sortOrder: 2 },
    { name: 'Science Fiction', slug: 'science-fiction', description: 'Futuristic and speculative fiction', sortOrder: 3 },
    { name: 'Fantasy', slug: 'fantasy', description: 'Magical worlds and epic adventures', sortOrder: 4 },
    { name: 'Historical Fiction', slug: 'historical-fiction', description: 'Stories set in historical periods', sortOrder: 5 },
    { name: 'Biography', slug: 'biography', description: 'True stories of remarkable people', sortOrder: 6 },
    { name: 'Self-Help', slug: 'self-help', description: 'Personal development and motivation', sortOrder: 7 },
    { name: 'Memoir', slug: 'memoir', description: 'Personal narratives and memories', sortOrder: 8 },
    { name: 'Travel', slug: 'travel', description: 'Journey and adventure narratives', sortOrder: 9 },
    { name: 'Cooking', slug: 'cooking', description: 'Recipes and culinary arts', sortOrder: 10 },
    { name: "Children's", slug: 'childrens', description: 'Books for young readers', sortOrder: 11 },
    { name: 'Young Adult', slug: 'young-adult', description: 'Coming-of-age stories', sortOrder: 12 },
    { name: 'Comics & Graphic Novels', slug: 'comics-graphic-novels', description: 'Visual storytelling', sortOrder: 13 },
    { name: 'Poetry', slug: 'poetry', description: 'Verse and poetic works', sortOrder: 14 },
    { name: 'Science', slug: 'science', description: 'Popular science and discovery', sortOrder: 15 },
    { name: 'Philosophy', slug: 'philosophy', description: 'Ideas and philosophical thought', sortOrder: 16 },
    { name: 'Business', slug: 'business', description: 'Entrepreneurship and business strategy', sortOrder: 17 },
    { name: 'Technology', slug: 'technology', description: 'Tech trends and digital transformation', sortOrder: 18 },
    { name: 'Health & Wellness', slug: 'health-wellness', description: 'Health, fitness and mindfulness', sortOrder: 19 },
    { name: 'Language Learning', slug: 'language-learning', description: 'Learn new languages', sortOrder: 20 },
  ];

  const categories: Record<string, string> = {};
  for (const cat of categoryData) {
    const created = await prisma.category.upsert({
      where: { slug: cat.slug },
      create: { ...cat, status: 'ACTIVE' },
      update: {},
    });
    categories[cat.slug] = created.id;
  }
  console.log('✅ Categories created');

  // ─── Authors ─────────────────────────────────────────────────────────────────
  const authorData = [
    { name: 'Arjun Patel', slug: 'arjun-patel', bio: 'Bestselling Indian author known for self-help and motivational books.' },
    { name: 'Priya Nair', slug: 'priya-nair', bio: 'Award-winning fiction writer from Kerala, known for her lyrical prose.' },
    { name: 'Vikram Anand', slug: 'vikram-anand', bio: 'Science fiction visionary exploring themes of AI and human consciousness.' },
    { name: 'Ananya Krishnan', slug: 'ananya-krishnan', bio: 'Romance novelist with over 2 million readers worldwide.' },
    { name: 'Rajan Mehta', slug: 'rajan-mehta', bio: 'Mystery and thriller writer, former IPS officer.' },
    { name: 'Sunita Desai', slug: 'sunita-desai', bio: 'Children\'s book author and illustrator with 30+ published titles.' },
    { name: 'Aditya Sharma', slug: 'aditya-sharma', bio: 'Tech entrepreneur and author writing about the future of technology.' },
    { name: 'Kavita Rao', slug: 'kavita-rao', bio: 'Celebrated poet and author of historical fiction.' },
    { name: 'Rohan Gupta', slug: 'rohan-gupta', bio: 'Business strategist and bestselling author on entrepreneurship.' },
    { name: 'Meera Iyer', slug: 'meera-iyer', bio: 'Wellness coach and author focused on mindfulness and mental health.' },
    { name: 'Deepak Verma', slug: 'deepak-verma', bio: 'Fantasy world-builder and creator of the Ashwatha Chronicles.' },
    { name: 'Nisha Pillai', slug: 'nisha-pillai', bio: 'Travel writer and photographer documenting India\'s hidden gems.' },
    { name: 'Sanjay Malhotra', slug: 'sanjay-malhotra', bio: 'Science communicator making complex topics accessible to everyone.' },
    { name: 'Ria Bose', slug: 'ria-bose', bio: 'Young adult fiction author creating stories about identity and belonging.' },
    { name: 'Karan Kapoor', slug: 'karan-kapoor', bio: 'Historical novelist bringing ancient India to vivid life.' },
  ];

  const authorIds: Record<string, string> = {};
  for (const author of authorData) {
    const created = await prisma.author.upsert({
      where: { slug: author.slug },
      create: author,
      update: {},
    });
    authorIds[author.slug] = created.id;
  }
  console.log('✅ Authors created');

  // ─── Publishers ───────────────────────────────────────────────────────────
  const publisherData = [
    { name: 'Penguin Random House India', slug: 'penguin-random-house-india', description: 'India\'s largest publishing group.' },
    { name: 'HarperCollins India', slug: 'harpercollins-india', description: 'Global publisher with strong Indian roots.' },
    { name: 'Rupa Publications', slug: 'rupa-publications', description: 'Iconic Indian publisher since 1936.' },
    { name: 'Juggernaut Books', slug: 'juggernaut-books', description: 'Mobile-first digital publisher.' },
    { name: 'Speaking Tiger Books', slug: 'speaking-tiger-books', description: 'Independent literary publisher.' },
    { name: 'Westland Books', slug: 'westland-books', description: 'Commercial fiction and non-fiction powerhouse.' },
  ];

  const publisherIds: Record<string, string> = {};
  for (const pub of publisherData) {
    const created = await prisma.publisher.upsert({
      where: { slug: pub.slug },
      create: pub,
      update: {},
    });
    publisherIds[pub.slug] = created.id;
  }
  console.log('✅ Publishers created');

  // ─── Books ─────────────────────────────────────────────────────────────────
  const booksData = [
    {
      title: 'The Art of Focus',
      slug: 'the-art-of-focus',
      isbn: '978-93-5520-001-1',
      description: 'A transformative guide to achieving laser-sharp focus in the age of distraction. Learn proven techniques used by peak performers to accomplish more in less time.',
      coverImageUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=600&fit=crop',
      language: 'English',
      publicationDate: new Date('2023-01-15'),
      pageCount: 285,
      rating: 4.5,
      reviewCount: 1248,
      featured: true,
      bestSeller: true,
      authorSlug: 'arjun-patel',
      publisherSlug: 'penguin-random-house-india',
      categories: ['self-help'],
      price: 399,
      discountPrice: 299,
    },
    {
      title: 'Monsoon Whispers',
      slug: 'monsoon-whispers',
      isbn: '978-93-5520-002-2',
      description: 'A sweeping romance set against the backdrop of Kerala\'s monsoon season. When childhood sweethearts reunite after a decade apart, old wounds and new desires collide.',
      coverImageUrl: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=600&fit=crop',
      language: 'English',
      publicationDate: new Date('2023-03-20'),
      pageCount: 342,
      rating: 4.7,
      reviewCount: 2156,
      featured: true,
      bestSeller: true,
      authorSlug: 'ananya-krishnan',
      publisherSlug: 'harpercollins-india',
      categories: ['romance'],
      price: 349,
      discountPrice: 249,
    },
    {
      title: 'Neon Horizon',
      slug: 'neon-horizon',
      isbn: '978-93-5520-003-3',
      description: 'In 2087, humanity has merged with artificial intelligence. Detective Aryan must solve a murder where the victim was entirely digital. A gripping sci-fi thriller.',
      coverImageUrl: 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=400&h=600&fit=crop',
      language: 'English',
      publicationDate: new Date('2023-05-10'),
      pageCount: 412,
      rating: 4.6,
      reviewCount: 987,
      featured: true,
      newLaunch: false,
      authorSlug: 'vikram-anand',
      publisherSlug: 'juggernaut-books',
      categories: ['science-fiction'],
      price: 449,
      discountPrice: 349,
    },
    {
      title: 'The Shadow Inspector',
      slug: 'the-shadow-inspector',
      isbn: '978-93-5520-004-4',
      description: 'When Mumbai\'s most respected judge is found dead in his locked chambers, Inspector Sharma must navigate a web of political intrigue and personal betrayal.',
      coverImageUrl: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=400&h=600&fit=crop',
      language: 'English',
      publicationDate: new Date('2022-11-05'),
      pageCount: 368,
      rating: 4.4,
      reviewCount: 1534,
      bestSeller: true,
      authorSlug: 'rajan-mehta',
      publisherSlug: 'rupa-publications',
      categories: ['mystery'],
      price: 399,
      discountPrice: null,
    },
    {
      title: 'Dragon\'s Throne',
      slug: 'dragons-throne',
      isbn: '978-93-5520-005-5',
      description: 'The first book in the Ashwatha Chronicles. Prince Kaveh must unite five warring kingdoms against an ancient evil that threatens to consume the world in darkness.',
      coverImageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=600&fit=crop',
      language: 'English',
      publicationDate: new Date('2023-07-01'),
      pageCount: 524,
      rating: 4.8,
      reviewCount: 3421,
      featured: true,
      bestSeller: true,
      authorSlug: 'deepak-verma',
      publisherSlug: 'westland-books',
      categories: ['fantasy'],
      price: 499,
      discountPrice: 399,
    },
    {
      title: 'Startup Sutra',
      slug: 'startup-sutra',
      isbn: '978-93-5520-006-6',
      description: 'The definitive guide to building a startup in India. From ideation to IPO, learn from founders who have done it and failed and risen again.',
      coverImageUrl: 'https://images.unsplash.com/photo-1553484771-371a605b060b?w=400&h=600&fit=crop',
      language: 'English',
      publicationDate: new Date('2023-02-14'),
      pageCount: 298,
      rating: 4.3,
      reviewCount: 876,
      featured: false,
      bestSeller: true,
      authorSlug: 'rohan-gupta',
      publisherSlug: 'penguin-random-house-india',
      categories: ['business'],
      price: 449,
      discountPrice: 349,
    },
    {
      title: 'Mind Over Chaos',
      slug: 'mind-over-chaos',
      isbn: '978-93-5520-007-7',
      description: 'A practical guide to mindfulness and mental wellness in the modern world. Backed by neuroscience and ancient wisdom, transform stress into strength.',
      coverImageUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=600&fit=crop&q=80',
      language: 'English',
      publicationDate: new Date('2023-04-22'),
      pageCount: 256,
      rating: 4.6,
      reviewCount: 1102,
      featured: false,
      newLaunch: true,
      authorSlug: 'meera-iyer',
      publisherSlug: 'speaking-tiger-books',
      categories: ['self-help', 'health-wellness'],
      price: 349,
      discountPrice: 249,
    },
    {
      title: 'The Forgotten Emperor',
      slug: 'the-forgotten-emperor',
      isbn: '978-93-5520-008-8',
      description: 'A sweeping historical novel about the last Mughal emperor, Bahadur Shah Zafar, and his descent from glory to exile in the turbulent year 1857.',
      coverImageUrl: 'https://images.unsplash.com/photo-1518373714866-3f1478910cc0?w=400&h=600&fit=crop',
      language: 'English',
      publicationDate: new Date('2022-08-15'),
      pageCount: 487,
      rating: 4.9,
      reviewCount: 2890,
      featured: true,
      bestSeller: true,
      authorSlug: 'karan-kapoor',
      publisherSlug: 'harpercollins-india',
      categories: ['historical-fiction'],
      price: 499,
      discountPrice: 399,
    },
    {
      title: 'Quantum Hearts',
      slug: 'quantum-hearts',
      isbn: '978-93-5520-009-9',
      description: 'When quantum physicist Dr. Aisha discovers she can observe parallel timelines, she faces an impossible choice between two versions of love.',
      coverImageUrl: 'https://images.unsplash.com/photo-1532012197267-da84d127e765?w=400&h=600&fit=crop',
      language: 'English',
      publicationDate: new Date('2023-09-01'),
      pageCount: 378,
      rating: 4.5,
      reviewCount: 654,
      newLaunch: true,
      featured: true,
      authorSlug: 'priya-nair',
      publisherSlug: 'juggernaut-books',
      categories: ['romance', 'science-fiction'],
      price: 399,
      discountPrice: 299,
    },
    {
      title: 'Algorithms of Life',
      slug: 'algorithms-of-life',
      isbn: '978-93-5520-010-0',
      description: 'How computer science principles can revolutionize how we make decisions, solve problems, and live our lives. A fascinating exploration of tech and philosophy.',
      coverImageUrl: 'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=400&h=600&fit=crop',
      language: 'English',
      publicationDate: new Date('2023-06-18'),
      pageCount: 312,
      rating: 4.4,
      reviewCount: 543,
      newLaunch: true,
      authorSlug: 'aditya-sharma',
      publisherSlug: 'westland-books',
      categories: ['technology', 'science'],
      price: 429,
      discountPrice: 329,
    },
    {
      title: 'Verses from the Banyan Tree',
      slug: 'verses-from-the-banyan-tree',
      isbn: '978-93-5520-011-1',
      description: 'A celebrated collection of poems exploring themes of memory, loss, identity, and belonging across generations of an Indian family.',
      coverImageUrl: 'https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=400&h=600&fit=crop',
      language: 'English',
      publicationDate: new Date('2022-03-25'),
      pageCount: 168,
      rating: 4.7,
      reviewCount: 389,
      authorSlug: 'kavita-rao',
      publisherSlug: 'speaking-tiger-books',
      categories: ['poetry'],
      price: 299,
      discountPrice: 199,
    },
    {
      title: 'Spice & Soul',
      slug: 'spice-and-soul',
      isbn: '978-93-5520-012-2',
      description: 'A culinary journey through India\'s diverse regional cuisines. 200+ recipes with stories, traditions, and the people behind the dishes.',
      coverImageUrl: 'https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?w=400&h=600&fit=crop',
      language: 'English',
      publicationDate: new Date('2023-10-05'),
      pageCount: 356,
      rating: 4.8,
      reviewCount: 1567,
      newLaunch: true,
      featured: true,
      authorSlug: 'sunita-desai',
      publisherSlug: 'rupa-publications',
      categories: ['cooking'],
      price: 549,
      discountPrice: 449,
    },
    {
      title: 'Between Two Monsoons',
      slug: 'between-two-monsoons',
      isbn: '978-93-5520-013-3',
      description: 'A young woman\'s journey through post-partition Bengal, exploring themes of displacement, identity, and the resilience of the human spirit.',
      coverImageUrl: 'https://images.unsplash.com/photo-1516979187457-637abb4f9353?w=400&h=600&fit=crop',
      language: 'English',
      publicationDate: new Date('2022-06-20'),
      pageCount: 415,
      rating: 4.6,
      reviewCount: 1234,
      authorSlug: 'priya-nair',
      publisherSlug: 'harpercollins-india',
      categories: ['historical-fiction', 'memoir'],
      price: 399,
      discountPrice: 299,
    },
    {
      title: 'Tech Titans of India',
      slug: 'tech-titans-of-india',
      isbn: '978-93-5520-014-4',
      description: 'The untold stories of India\'s most successful technology entrepreneurs—their struggles, pivots, and the lessons that built billion-dollar companies.',
      coverImageUrl: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=400&h=600&fit=crop',
      language: 'English',
      publicationDate: new Date('2023-08-12'),
      pageCount: 324,
      rating: 4.2,
      reviewCount: 678,
      newLaunch: true,
      authorSlug: 'aditya-sharma',
      publisherSlug: 'penguin-random-house-india',
      categories: ['biography', 'technology', 'business'],
      price: 449,
      discountPrice: 349,
    },
    {
      title: 'Lost in Ladakh',
      slug: 'lost-in-ladakh',
      isbn: '978-93-5520-015-5',
      description: 'A solo traveler\'s memoir of six months wandering through the remote valleys and monasteries of Ladakh, finding peace and purpose in the high Himalayas.',
      coverImageUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=600&fit=crop',
      language: 'English',
      publicationDate: new Date('2023-03-08'),
      pageCount: 284,
      rating: 4.5,
      reviewCount: 892,
      authorSlug: 'nisha-pillai',
      publisherSlug: 'westland-books',
      categories: ['travel', 'memoir'],
      price: 349,
      discountPrice: 249,
    },
    {
      title: 'Stars & Stardust',
      slug: 'stars-and-stardust',
      isbn: '978-93-5520-016-6',
      description: 'The cosmos explained for curious minds of all ages. From the Big Bang to black holes, explore the universe\'s greatest mysteries in vivid detail.',
      coverImageUrl: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=400&h=600&fit=crop',
      language: 'English',
      publicationDate: new Date('2023-11-15'),
      pageCount: 298,
      rating: 4.7,
      reviewCount: 543,
      newLaunch: true,
      authorSlug: 'sanjay-malhotra',
      publisherSlug: 'rupa-publications',
      categories: ['science'],
      price: 399,
      discountPrice: 299,
    },
    {
      title: 'Storm of Crowns',
      slug: 'storm-of-crowns',
      isbn: '978-93-5520-017-7',
      description: 'Book 2 of the Ashwatha Chronicles. With the kingdom united, a new threat emerges from across the Crimson Sea. Epic fantasy at its finest.',
      coverImageUrl: 'https://images.unsplash.com/photo-1585834377963-37b6eaac8b0e?w=400&h=600&fit=crop',
      language: 'English',
      publicationDate: new Date('2023-12-01'),
      pageCount: 561,
      rating: 4.9,
      reviewCount: 2134,
      newLaunch: true,
      featured: true,
      bestSeller: true,
      authorSlug: 'deepak-verma',
      publisherSlug: 'westland-books',
      categories: ['fantasy'],
      price: 549,
      discountPrice: 449,
    },
    {
      title: 'The Mumbai Chronicles',
      slug: 'the-mumbai-chronicles',
      isbn: '978-93-5520-018-8',
      description: 'A noir mystery set in the dark underbelly of Mumbai. When three unconnected murders point to a single killer, Inspector Sharma enters a world of shadows.',
      coverImageUrl: 'https://images.unsplash.com/photo-1495640388908-05fa85288e61?w=400&h=600&fit=crop',
      language: 'English',
      publicationDate: new Date('2023-09-20'),
      pageCount: 395,
      rating: 4.5,
      reviewCount: 1089,
      newLaunch: true,
      authorSlug: 'rajan-mehta',
      publisherSlug: 'rupa-publications',
      categories: ['mystery'],
      price: 399,
      discountPrice: 299,
    },
    {
      title: 'Wings of Tomorrow',
      slug: 'wings-of-tomorrow',
      isbn: '978-93-5520-019-9',
      description: 'For young readers aged 12+. Maya discovers she can communicate with birds and learns that the secret to saving her city lies in an ancient prophecy.',
      coverImageUrl: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&h=600&fit=crop',
      language: 'English',
      publicationDate: new Date('2023-07-15'),
      pageCount: 312,
      rating: 4.6,
      reviewCount: 2456,
      featured: true,
      authorSlug: 'ria-bose',
      publisherSlug: 'penguin-random-house-india',
      categories: ['young-adult', 'fantasy'],
      price: 299,
      discountPrice: 199,
    },
    {
      title: 'The Mindful CEO',
      slug: 'the-mindful-ceo',
      isbn: '978-93-5520-020-0',
      description: 'How top executives use mindfulness, emotional intelligence, and purpose-driven leadership to build organizations that last.',
      coverImageUrl: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=400&h=600&fit=crop',
      language: 'English',
      publicationDate: new Date('2023-10-30'),
      pageCount: 267,
      rating: 4.3,
      reviewCount: 432,
      newLaunch: true,
      authorSlug: 'rohan-gupta',
      publisherSlug: 'juggernaut-books',
      categories: ['business', 'self-help'],
      price: 449,
      discountPrice: 349,
    },
  ];

  const bookIds: Record<string, string> = {};
  for (const bookData of booksData) {
    const { categories: bookCategories, authorSlug, publisherSlug, price, discountPrice, ...rest } = bookData;

    const existing = await prisma.book.findUnique({ where: { slug: rest.slug } });
    if (existing) {
      bookIds[rest.slug] = existing.id;
      continue;
    }

    const book = await prisma.book.create({
      data: {
        ...rest,
        authorId: authorIds[authorSlug],
        publisherId: publisherIds[publisherSlug],
        categories: {
          create: bookCategories.map((slug) => ({ categoryId: categories[slug] })),
        },
        prices: {
          create: [
            { format: 'EPUB' as BookFormat, price, discountPrice: discountPrice ?? undefined, active: true },
            { format: 'PDF' as BookFormat, price: price + 50, discountPrice: discountPrice ? discountPrice + 50 : undefined, active: true },
          ],
        },
        assets: {
          create: [
            { fileUrl: `https://mock-cdn.bookverse.app/ebooks/${rest.slug}.epub`, fileType: 'EPUB' as BookFormat, fileSize: 1024 * 1024 * 2, version: '1.0' },
          ],
        },
      },
    });
    bookIds[rest.slug] = book.id;
  }
  console.log('✅ Books created');

  // ─── Sample Reviews ──────────────────────────────────────────────────────────
  const reviewData = [
    { bookSlug: 'the-art-of-focus', rating: 5, title: 'Life-changing read', body: 'This book transformed how I approach my work. Highly recommended for anyone struggling with focus.' },
    { bookSlug: 'monsoon-whispers', rating: 5, title: 'Beautifully written', body: 'The prose is lyrical and the romance is perfectly paced. Cried at the ending.' },
    { bookSlug: 'dragons-throne', rating: 5, title: 'Best Indian fantasy', body: 'The world-building is extraordinary. Can\'t wait for the next book!' },
    { bookSlug: 'the-forgotten-emperor', rating: 5, title: 'Historical masterpiece', body: 'Meticulous research meets brilliant storytelling. A must-read.' },
  ];

  for (const { bookSlug: _slug, ...reviewFields } of reviewData) {
    const bookId = bookIds[_slug];
    if (!bookId) continue;
    await prisma.review.upsert({
      where: { userId_bookId: { userId: demoUser.id, bookId } },
      create: { userId: demoUser.id, bookId, ...reviewFields, verified: true },
      update: {},
    });
  }
  console.log('✅ Reviews created');

  // ─── Coupons ─────────────────────────────────────────────────────────────────
  const couponsData = [
    {
      code: 'WELCOME20',
      description: '20% off your first order',
      discountType: 'PERCENTAGE',
      discountValue: 20,
      minOrderValue: 200,
      maxDiscount: 100,
      validFrom: new Date('2024-01-01'),
      validTo: new Date('2025-12-31'),
      active: true,
    },
    {
      code: 'SAVE50',
      description: '₹50 off orders above ₹300',
      discountType: 'FIXED',
      discountValue: 50,
      minOrderValue: 300,
      validFrom: new Date('2024-01-01'),
      validTo: new Date('2025-12-31'),
      active: true,
    },
    {
      code: 'READER10',
      description: '10% off for bookworms',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minOrderValue: 100,
      maxDiscount: 50,
      validFrom: new Date('2024-01-01'),
      validTo: new Date('2025-12-31'),
      active: true,
    },
  ];

  for (const coupon of couponsData) {
    await prisma.coupon.upsert({
      where: { code: coupon.code },
      create: coupon,
      update: {},
    });
  }
  console.log('✅ Coupons created (WELCOME20, SAVE50, READER10)');

  // ─── Demo User Address ────────────────────────────────────────────────────
  const existingAddress = await prisma.address.findFirst({ where: { userId: demoUser.id } });
  if (!existingAddress) {
    await prisma.address.create({
      data: {
        userId: demoUser.id,
        label: 'HOME',
        firstName: 'Priya',
        lastName: 'Sharma',
        line1: '42 MG Road',
        line2: 'Koramangala 5th Block',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560095',
        country: 'India',
        phone: '+91-9876543210',
        isDefault: true,
      },
    });
  }
  console.log('✅ Demo address created');

  console.log('\n🎉 Seed completed successfully!');
  console.log('\n📋 Login credentials:');
  console.log('   Admin: admin@bookverse.app / Admin@123456');
  console.log('   User:  demo@bookverse.app  / User@123456');
  console.log('\n🎁 Coupon codes: WELCOME20, SAVE50, READER10');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

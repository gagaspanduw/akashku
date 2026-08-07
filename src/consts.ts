// Site-wide constants. Change these in ONE place.

export const SITE = {
  name: 'Akashku',
  title: 'Akashku — Tech & Web3 News Indonesia',
  tagline: 'Langit teknologi dan web3 Indonesia',
  description:
    'Berita harian tentang teknologi, AI, dan web3 di Indonesia. Ditulis ulang dengan sudut pandang lokal.',
  url: 'https://akashku.my.id',
  locale: 'id_ID',
  language: 'id',
  author: 'Tim Akashku',
  email: 'halo@akashku.my.id',
  twitter: '@akashku',
  twitterHandle: '@akashku',
  ogImage: '/og-default.png',
  foundedYear: 2026,
};

export const NAV = [
  { href: '/', label: 'Beranda' },
  { href: '/news', label: 'Berita' },
  { href: '/categories/tech', label: 'Tech' },
  { href: '/categories/web3', label: 'Web3' },
  { href: '/categories/ai', label: 'AI' },
  { href: '/about', label: 'Tentang' },
];

export const CATEGORIES = {
  tech: {
    name: 'Tech',
    description: 'Berita teknologi umum, gadget, startup, dan kebijakan digital.',
    color: '#3b82f6',
  },
  web3: {
    name: 'Web3',
    description: 'Cryptocurrency, blockchain, NFT, DeFi, dan adopsi web3 di Indonesia.',
    color: '#8b5cf6',
  },
  ai: {
    name: 'AI',
    description: 'Kecerdasan buatan, machine learning, dan dampaknya di Indonesia.',
    color: '#10b981',
  },
} as const;

export const SOCIAL = [
  { name: 'Twitter', href: 'https://twitter.com/akashku', icon: 'twitter' },
  { name: 'GitHub', href: 'https://github.com/akashku', icon: 'github' },
  { name: 'RSS', href: '/rss.xml', icon: 'rss' },
];

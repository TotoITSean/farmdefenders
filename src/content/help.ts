/**
 * "Help Real Farmers" page: organisations, grouped by the kind of help.
 * `url: null` marks an organisation whose website no longer exists
 * (the name is kept, without a link).
 */

export interface Organisation {
  name: string;
  url: string | null;
}

export interface HelpCategory {
  slug: string;
  title: string;
  organisations: Organisation[];
}

export const HELP_CATEGORIES: readonly HelpCategory[] = [
  {
    slug: 'rural-radio',
    title: 'Rural Radio',
    organisations: [
      { name: 'Farm Radio International', url: 'https://farmradio.org/' },
      // farmervoice.org: the site now fails with an invalid TLS certificate.
      { name: 'Farmer Voice Radio', url: null },
    ],
  },
  {
    slug: 'community-knowledge-workers',
    title: 'Community Knowledge Workers',
    // The original deep link (…/mobile-phone-solutions/agriculture) returns 404.
    organisations: [{ name: 'Grameen Foundation', url: 'https://grameenfoundation.org/' }],
  },
  {
    slug: 'technology',
    title: 'Technology',
    organisations: [{ name: 'Technoserve', url: 'https://www.technoserve.org/' }],
  },
  {
    slug: 'micro-finance',
    title: 'Micro-Finance',
    organisations: [{ name: 'Kiva', url: 'https://www.kiva.org/lend-by-category/agriculture' }],
  },
  {
    slug: 'village-support',
    title: 'Village Support',
    // toadoptavillage.org no longer resolves.
    organisations: [{ name: 'Adopt a Village', url: null }],
  },
  {
    slug: 'other',
    title: 'Other',
    organisations: [
      // farmerswithoutborders.org no longer resolves.
      { name: 'Farmers without Borders', url: null },
      { name: 'Mexico Medical Missions', url: 'https://mexicomedical.org/' },
    ],
  },
];

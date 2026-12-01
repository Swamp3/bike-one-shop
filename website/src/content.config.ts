// Content collections of the native site (decision d33): stores, brands, legal, blog.
// The store files are COPIES written by `npm run data:sync` from business-data/ (decision d103); never edit them by hand.
import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

const time = z.string().regex(/^\d{2}:\d{2}$/);

const stores = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/stores' }),
  schema: z.object({
    order: z.number().int(),
    name: z.string(),
    street: z.string(),
    postalCode: z.string().regex(/^\d{5}$/),
    city: z.string(),
    phone: z.string(),
    phoneTel: z.string().regex(/^\+\d+$/),
    email: z.string().email(),
    bookingPath: z.string().startsWith('/').endsWith('/'),
    bookingUrl: z.string().url().startsWith('https://www.etermin.net/'),
    // WGS84, 5 decimals (about 1 m): one Nominatim lookup of the address, decision d102
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    hours: z.array(z.object({
      label: z.string(),
      short: z.string(),
      days: z.array(z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'])).min(1),
      opens: time,
      closes: time,
    })).min(1),
    // derived by business-data: the days no group lists
    closed: z.string(),
    // special hours of this store (business-data/data/special-hours.json), one range each; pages show those within 60 days (stores.ts)
    special: z.array(z.object({
      from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      closed: z.boolean(),
      opens: time.optional(),
      closes: time.optional(),
      note: z.string().optional(),
    })),
  }),
});

const brands = defineCollection({
  loader: file('./src/content/brands.json'),
  schema: z.object({ name: z.string(), logo: z.string().regex(/^[a-z0-9-]+\.svg$/), scale: z.number().min(0.5).max(1.5).optional() }),
});

// Legal pages: the captured text, word for word (no rewriting without the owner's legal review).
const legal = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/legal' }),
  schema: z.object({ title: z.string(), seoTitle: z.string(), description: z.string() }),
});

// The five blog posts: body text word for word from the old site, SEO title and description written from the post's
// own text, image chosen from src/assets/photos.
const blog = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/blog' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    seoTitle: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    modified: z.coerce.date(),
    excerpt: z.string(),
    image: image(),
    imageAlt: z.string(),
  }),
});

export const collections = { stores, brands, legal, blog };

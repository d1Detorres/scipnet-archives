import { string, array, object, number, enum as enumeration, literal } from 'zod';
export const wiki = 'https://scp-wiki.wikidot.com/';
export const license = 'https://creativecommons.org/licenses/by-sa/3.0/';
export const slug = /^[a-z][a-z0-9-]+$/;
export const recordSchema = object({
  id: string().regex(/^SCP-\d{3,}$/), slug: string().regex(slug), number: number().int().min(1),
  title: string().min(1), authors: array(string().min(1)).min(1), aliases: array(string()),
  source: string().url().startsWith(wiki), license: literal(license), series: number().int().min(1),
  classification: string().min(1), containment: string().optional(), disruption: string().optional(), risk: string().optional(),
  tags: array(string()), links: array(string().regex(slug)), html: string().min(80),
  excerpt: string(), digest: string().length(64), published: string(), updated: string(),
  headings: array(object({ id: string(), label: string() })),
  omitted: object({ media: number().int().nonnegative(), interactive: number().int().nonnegative() }),
});
export const kinds = ['Facilities','Personnel','Task Forces','Groups of Interest','Departments','Incidents','Tales','Canons'];
export const entitySchema = object({
  slug: string().regex(slug), id: string().min(1), title: string().min(1), kind: enumeration(kinds),
  summary: string().min(10), source: string().url().startsWith(wiki),
  links: array(object({ to: string().regex(slug), evidence: string().url().startsWith(wiki) })).optional(),
  location: object({ label: string(), region: string(), type: string(),
    precision: enumeration(['Documented','Approximate','Fictional','Undisclosed','Unknown']),
    longitude: number().min(-180).max(180).optional(), latitude: number().min(-90).max(90).optional() }).optional()
});

import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { load } from 'cheerio';
import { recordSchema, entitySchema } from './model.mjs';
import { safeTags } from './transform.mjs';

export function validateRecords(records) {
  if (!Array.isArray(records) || !records.length) throw new Error('No article records');
  const slugs = new Set(records.map(record=>record.slug));
  if (slugs.size !== records.length) throw new Error('Duplicate article slugs');
  for (const record of records) {
    recordSchema.parse(record);
    if (record.slug !== record.id.toLowerCase() || Number(record.id.slice(4)) !== record.number) throw new Error('Identifier mismatch for '+record.id);
    if (record.series !== Math.floor(record.number/1000)+1) throw new Error('Series mismatch for '+record.id);
    if (record.links.some(link=>!slugs.has(link))) throw new Error('Unknown relation in '+record.id);
    const $ = load(record.html,null,false);
    $('*').each((_,element)=>{
      if (!safeTags.includes(element.tagName)) throw new Error('Unexpected element '+element.tagName);
      for (const [key,value] of Object.entries(element.attribs)) {
        if (/^on|style|src/i.test(key) || (key==='href' && !/^(#|https?:\/\/)/i.test(value))) throw new Error('Unsafe attribute '+key);
      }
    });
  }
  return slugs;
}
export function validateEntities(entities, slugs) {
  for (const entity of entities) {
    entitySchema.parse(entity);
    if (slugs.has(entity.slug)) throw new Error('Duplicate entity '+entity.slug);
    slugs.add(entity.slug);
    const loc = entity.location;
    if (loc && (loc.latitude===undefined)!==(loc.longitude===undefined)) throw new Error('Incomplete coordinates');
    if (loc && ['Fictional','Undisclosed','Unknown'].includes(loc.precision) && loc.latitude!==undefined) throw new Error('Unverified coordinates');
  }
  for (const entity of entities) for (const link of entity.links || []) {
    if (!slugs.has(link.to)) throw new Error('Unknown edge '+link.to);
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const articles = JSON.parse(await readFile('content/articles.json','utf8'));
  const entities = JSON.parse(await readFile('content/entities.json','utf8'));
  validateEntities(entities,validateRecords(articles));
  console.log(articles.length+' articles and '+entities.length+' directory entries passed validation.');
}

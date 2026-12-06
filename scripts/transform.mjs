import sanitizeHtml from 'sanitize-html';
import { load } from 'cheerio';
import { createHash } from 'node:crypto';
import { recordSchema, wiki, license } from './model.mjs';

const classes = new Set(['safe','euclid','keter','thaumiel','apollyon','archon','ticonderoga','neutralized','explained','esoteric-class','classless','pending','decommissioned']);
const labels = /^(special containment procedures|description|addend(?:um|a)|appendix|interview|experiment|incident|exploration|discovery|recovery|foreword|transcript|log)(?:[\s:\d.—/-]|$)/i;
const sourceChrome = '[id^="u-credit"],[class*="licensebox"],[id*="licensebox"],.footer-wikiwalk-nav,.creditRate,.creditBox,.rate-box-with-credit,.page-rate-widget-box,.wikiwalk-footer,#toc,.scp-image-block .image-caption:empty';
const sourceMedia = 'img,picture,video,audio,svg,canvas,object,embed';
export const safeTags = ['a','abbr','b','blockquote','br','caption','cite','code','col','colgroup','dd','del','details','div','dl','dt','em','figcaption','figure','h2','h3','h4','h5','h6','hr','i','ins','kbd','li','mark','ol','p','pre','q','s','samp','small','span','strong','sub','summary','sup','table','tbody','td','th','thead','tfoot','time','tr','u','ul','var'];
const plain = (value) => value.replace(/\s+/g, ' ').trim();
const validHost = new Set(['scpwiki.com','www.scpwiki.com','scp-wiki.wikidot.com']);

export function clean(raw, id, included) {
  const $ = load(raw, null, false);
  $(sourceChrome).remove();
  const omitted = { media: $(sourceMedia).length, interactive: $('iframe,script,form,.yui-navset,.modal,.dialog').length };
  $(sourceMedia+',iframe,script,style,form,button,input,template,textarea,noscript,link,meta').remove();
  $('.scp-image-block,figure').each((_, el) => {
    const node = $(el);
    if (plain(node.text())) node.addClass('media-caption');
    else node.remove();
  });
  $('.collapsible-block').each((_, el) => {
    const node = $(el);
    const summary = plain(node.children('.collapsible-block-folded').first().text()) || 'Expand document section';
    const content = node.children('.collapsible-block-unfolded').children('.collapsible-block-content').first();
    if (!content.length) return;
    const details = $('<details></details>').append($('<summary></summary>').text(summary)).append(content.contents());
    node.replaceWith(details);
  });
  $('.yui-navset').each((_, el) => {
    const node = $(el);
    const titles = node.children('.yui-nav').children('li').map((__, child) => plain($(child).text())).get();
    node.children('.yui-content').children('div').each((i, panel) => {
      const details = $('<details open></details>').append($('<summary></summary>').text(titles[i] || 'Document panel')).append($(panel).contents());
      details.insertBefore(node);
    });
    node.remove();
  });
  $('h1').each((_, el) => $(el).replaceWith($('<h2></h2>').attr('id', $(el).attr('id') || '').append($(el).contents())));
  $('p').each((_, el) => {
    const node = $(el);
    const bold = node.children('strong,b').first();
    if (!bold.length || !labels.test(plain(bold.text())) || !node.text().trim().startsWith(bold.text().trim())) return;
    const heading = $('<h2></h2>').text(plain(bold.text()).replace(/:$/, ''));
    node.before(heading);
    bold.remove();
    if (!plain(node.text()) && !node.children().length) node.remove();
  });
  const anchor = (text) => id+'-'+text.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0,95);
  const idMap = new Map();
  const issued = new Set();
  const headings = [];
  function issue(base) {
    let result = base;
    let suffix = 1;
    while (issued.has(result)) { suffix++; result = base+'-'+suffix; }
    issued.add(result);
    return result;
  }
  $('[id],h2,h3,h4').each((_, el) => {
    const node = $(el);
    const old = node.attr('id');
    const label = plain(node.text());
    if (!old && !label) { node.removeAttr('id'); return; }
    const key = issue(anchor(old || label.toLowerCase()));
    if (old && !idMap.has(old)) idMap.set(old, key);
    node.attr('id', key);
    if (/^h[234]$/.test(el.tagName) && label) headings.push({id:key,label:label.slice(0,120)});
  });
  const links = new Set();
  $('a[href]').each((_, el) => {
    const node = $(el);
    const href = (node.attr('href') || '').trim();
    if (href.startsWith('#')) {
      const key = idMap.get(href.slice(1));
      if (key) node.attr('href','#'+key);
      else node.removeAttr('href');
      return;
    }
    try {
      const resolved = new URL(href, wiki+id);
      if (resolved.protocol !== 'https:' && resolved.protocol !== 'http:') { node.removeAttr('href'); return; }
      if (validHost.has(resolved.hostname)) {
        resolved.protocol = 'https:';
        const slug = resolved.pathname.replace(/^\/|\/$/g, '');
        if (included.has(slug) && slug !== id) {
          const target = included.get(slug);
          node.attr('data-dossier',target);
          if (!node.closest('.wikiwalk,.footnotes-footer').length) links.add(target);
        }
      }
      node.attr('href',resolved.href).attr('rel','noopener noreferrer');
    } catch { node.removeAttr('href'); }
  });
  const excerptNode = $('h2').filter((_, n) => plain($(n).text()).toLowerCase() === 'description').first().next();
  const paragraph = plain(excerptNode.text() || $('p').filter((_, n) => plain($(n).text()).length > 100).first().text());
  const excerpt = paragraph.length > 178 ? paragraph.slice(0,175).replace(/\s+\S*$/,'')+'…' : paragraph;
  const html = sanitizeHtml($.html(), {
    allowedTags: safeTags,
    allowedAttributes: { '*': ['id','lang','dir'], div:['class'], span:['class'], a:['href','rel','data-dossier'],
      th:['rowspan','colspan','scope'], td:['rowspan','colspan'], ol:['start','type'], li:['value'], details:['open'], time:['datetime'] },
    allowedClasses: { div:['media-caption','footnotes-footer','blockquote','redacted','content-warning','footnote-footer'],
      span:['redacted','spoiler','footnoteref'] },
    allowedSchemes: ['https','http'], allowProtocolRelative:false,
    nonTextTags: ['style','script','textarea','option','xmp','template','noscript'],
  });
  return { html, omitted, links: [...links], headings, excerpt };
}

export function transform(raw, reviewed, included) {
  const [title, authors, aliases = []] = reviewed;
  const tags = [...new Set(raw.tags)].filter(tag => !tag.startsWith('_'));
  const body = clean(raw.raw_content, raw.link, included);
  const acs = load(raw.raw_content, null, false);
  const citation = acs('p').map((_, node)=>plain(acs(node).text())).get().find(text=>text.includes('from the SCP Wiki. Source:'));
  if (!citation || !authors.every(author=>citation.toLowerCase().includes(author.toLowerCase())) ||
      !raw.raw_content.includes(license)) {
    throw new Error('Review changed attribution or license for '+raw.scp);
  }
  const getAcs = (selector) => {
    const node = acs(selector).first();
    const text = plain(node.find('.class-text').first().text() || node.text()).replace(/^(containment|disruption|risk)\s+class\s*:?\s*/i,'');
    return text && text.length < 45 ? text : undefined;
  };
  const displayClass = raw.raw_content.match(/Object Class:\s*<\/(?:strong|b)>\s*([a-z][a-z -]{1,25})(?=\s*(?:<|$))/i)?.[1]?.trim();
  const containment = getAcs('.contain-class,.containment-class');
  const namedClass = (displayClass || containment || '').toLowerCase();
  const classification = classes.has(namedClass) ? namedClass : tags.find(tag=>classes.has(tag)) || 'unclassified';
  return recordSchema.parse({
    id: raw.scp, slug: raw.scp.toLowerCase(), number: raw.scp_number, title, authors, aliases,
    source: wiki+raw.link, license, series: Number(raw.series.match(/\d+/)?.[0]),
    tags, classification, containment, disruption: getAcs('.disrupt-class,.disruption-class'), risk: getAcs('.risk-class'),
    ...body,
    published: raw.created_at || '', updated: raw.history?.at(-1)?.date || raw.created_at || '',
    digest: createHash('sha256').update(raw.raw_content).digest('hex'),
  });
}

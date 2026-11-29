// Second PubMed sweep: chronic affect -> psychiatric outcomes, protective factors, emotion granularity.
const BASE = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const QUERIES = [
  ['allostatic load chronic stress depression', '"allostatic load"[MeSH] AND depression AND (meta-analysis[pt] OR review[pt])'],
  ['hpa axis cortisol resistance depression', 'cortisol resistance depression HPA axis'],
  ['dopamine hypothesis schizophrenia', 'dopamine hypothesis schizophrenia (review[pt] OR meta-analysis[pt])'],
  ['inflammation cytokines depression meta', 'inflammation cytokines depression meta-analysis'],
  ['resilience protective factors depression', 'resilience protective factors depression (meta-analysis[pt] OR systematic review)'],
  ['emotion differentiation granularity', 'emotion differentiation granularity'],
  ['chronic stress sensitization psychosis', 'stress sensitization psychosis schizophrenia'],
  ['bdnf stress depression', 'BDNF stress depression (review[pt] OR meta-analysis[pt])'],
  ['sleep deprivation cortisol mood', 'sleep deprivation cortisol mood'],
  ['social support cortisol buffering', 'social support cortisol stress buffering'],
  ['anxiety disorder hpa axis meta', 'anxiety disorder HPA axis cortisol meta-analysis'],
  ['burnout cortisol meta', 'burnout cortisol (meta-analysis[pt] OR systematic review[pt])'],
];

const out = [];
for (const [name, term] of QUERIES) {
  const u = `${BASE}esearch.fcgi?db=pubmed&retmode=json&retmax=3&sort=relevance&term=${encodeURIComponent(term)}`;
  let ids = [];
  try {
    const r = await fetch(u, { headers: { 'user-agent': 'dsh-fatfish-mood/0.2' } });
    const j = await r.json();
    ids = j?.esearchresult?.idlist || [];
  } catch (e) {
    out.push({ name, term, error: String(e).slice(0, 120), items: [] });
    await sleep(450);
    continue;
  }
  const items = [];
  if (ids.length) {
    const s = `${BASE}esummary.fcgi?db=pubmed&retmode=json&id=${ids.join(',')}`;
    try {
      const r2 = await fetch(s, { headers: { 'user-agent': 'dsh-fatfish-mood/0.2' } });
      const j2 = await r2.json();
      for (const id of ids) {
        const d = j2?.result?.[id];
        if (!d) continue;
        items.push({
          pmid: id,
          title: d.title,
          journal: d.fulljournalname || d.source,
          year: (d.pubdate || '').split(' ')[0],
          type: (d.pubtype || []).join(','),
        });
      }
    } catch (e) {
      items.push({ error: String(e).slice(0, 120) });
    }
  }
  out.push({ name, term, count: ids.length, items });
  await sleep(450);
}

const fs = await import('node:fs');
fs.writeFileSync(new URL('./pubmed-probe2.json', import.meta.url), JSON.stringify(out, null, 2));
for (const g of out) {
  console.log(`\n## ${g.name} (${g.items?.length || 0})`);
  for (const i of g.items || []) console.log(`- ${i.pmid || '?'} | ${i.title} | ${i.journal} ${i.year}`);
}

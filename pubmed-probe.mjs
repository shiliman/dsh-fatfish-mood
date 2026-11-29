const queries = [
  "emotion cortisol meta-analysis",
  "anger testosterone challenge competition",
  "oxytocin trust social closeness",
  "tryptophan depletion mood serotonin",
  "positive affect cortisol diurnal slope",
  "loneliness cortisol inflammation",
  "anxiety noradrenaline arousal physiological",
  "endorphin pleasure exercise mood",
  "sadness cytokine inflammation sickness behavior",
  "music mood hormone cortisol"
];
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const out = [];
for (const q of queries) {
  const u1 = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=3&sort=relevance&term=" + encodeURIComponent(q);
  const r1 = await fetch(u1).then(r => r.json());
  const ids = r1.esearchresult?.idlist || [];
  await sleep(450);
  if (!ids.length) { out.push({ q, ids: [], items: [] }); continue; }
  const u2 = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&retmode=json&id=" + ids.join(",");
  const r2 = await fetch(u2).then(r => r.json());
  const items = ids.map(id => {
    const d = r2.result?.[id] || {};
    return { pmid: id, title: d.title, journal: d.fulljournalname || d.source, date: d.pubdate, type: d.pubtype };
  });
  out.push({ q, ids, items });
  await sleep(450);
}
console.log(JSON.stringify(out, null, 1));

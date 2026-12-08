// What the weekly update may add to a pack, and nothing more. An automatic rule is a list of literal phrases, always weak,
// never raised to strong, and with no fix: the worst a bad phrase can do is put a faint mark on a draft.
export function withAuto(written, auto) {
  const later = auto.checkedAt && Date.parse(auto.checkedAt) > Date.parse(written.generatedAt);
  const generatedAt = later ? auto.checkedAt : written.generatedAt;
  const pack = { ...written, generatedAt, version: later ? generatedAt.slice(0, 10).replaceAll('-', '.') : written.version };
  if (later && auto.guideRevision) pack.sources = [...written.sources, { name: 'Wikipedia: Signs of AI writing, watched weekly', revision: auto.guideRevision, retrieved: generatedAt.slice(0, 10) }];
  if (!auto.phrases?.length) return pack;
  pack.rules = [...written.rules, {
    id: 'guide-watchlist', group: 'watched phrases', sign: 'Phrases newly listed by the field guide', kind: 'words',
    match: auto.phrases.map((p) => p.phrase), severity: 'weak', status: 'rising',
    message: 'Recently added to the public guide to AI writing. Added automatically, so it never counts as strong.',
    source: { name: 'Wikipedia: Signs of AI writing', section: 'Words to watch', license: 'CC BY-SA 4.0', url: 'https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing' },
  }];
  return pack;
}

export function chunkNames(paths) {
  return paths
    .map((path) => /^(?:\/_next\/)?static\/chunks\/(.+\.js)$/.exec(path)?.[1])
    .filter(Boolean);
}

export function referencedChunks(source) {
  return chunkNames(
    Array.from(
      source.matchAll(/"((?:\/_next\/)?static\/chunks\/[^"\\]+\.js)"/g),
      (match) => match[1],
    ),
  );
}

export function findImportChunks(importers, sources, identifiesTarget) {
  const matches = [];
  for (const importer of importers) {
    // Turbopack 16.5 emits plain import() as a .v() loader with one array of
    // chunk URLs per import. The react-loadable manifest omits these imports.
    const loaders = (sources.get(importer) ?? "").matchAll(
      /\.v\([\w$]+=>Promise\.all\((\[[^\n]*?\])\.map\(/g,
    );
    for (const [, paths] of loaders) {
      const chunks = [...new Set(referencedChunks(paths))];
      if (chunks.some((chunk) => identifiesTarget(sources.get(chunk) ?? ""))) {
        matches.push(chunks);
      }
    }
  }
  return matches.length === 1 ? matches[0] : undefined;
}

export function reachableChunks(entries, sources) {
  const chunks = new Set(entries);
  for (const chunk of chunks) {
    const source = sources.get(chunk);
    if (source === undefined) throw new Error(`missing chunk ${chunk}`);
    for (const dependency of referencedChunks(source)) chunks.add(dependency);
  }
  return chunks;
}

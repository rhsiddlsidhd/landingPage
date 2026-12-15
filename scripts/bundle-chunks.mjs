export function isEmptyHtml(html) {
  return html.trim().length === 0;
}

const isDynamicSegment = (segment) => /^\[.+\]$/.test(segment);

export function uncoveredDynamicRoutes(skippedRoutes, measuredRoutes) {
  const concreteRoutes = measuredRoutes
    .map((route) => route.split("/"))
    .filter((segments) => !segments.some(isDynamicSegment));

  return skippedRoutes.filter((route) => {
    const pattern = route.split("/");
    if (!pattern.some(isDynamicSegment)) return false;
    return !concreteRoutes.some(
      (segments) =>
        segments.length === pattern.length &&
        pattern.every((segment, index) =>
          isDynamicSegment(segment)
            ? segments[index].length > 0
            : segment === segments[index],
        ),
    );
  });
}

export function chunkNames(paths) {
  const names = [];
  for (const path of paths) {
    const [pathname] = path.split(/[?#]/, 1);
    const match = /(?:^|\/)static\/chunks\/(.+\.js)$/.exec(pathname);
    if (match) names.push(match[1]);
    else if (pathname.endsWith(".js")) {
      throw new Error(`unexpected JavaScript chunk path ${path}`);
    }
  }
  return names;
}

export function referencedChunks(source) {
  return chunkNames(
    Array.from(
      source.matchAll(/(["'])([^"'\\\s]*static\/chunks\/[^"'\\]+)\1/g),
      (match) => match[2],
    ),
  );
}

// jobs-index.json may be emitted as an object literal or a JSON.parse string.
export function isJobIndex(source) {
  return (
    /\baliases(?:\\?["'])?\s*:\s*\[/.test(source) &&
    /\bchosung(?:\\?["'])?\s*:/.test(source) &&
    /\bisco08(?:\\?["'])?\s*:/.test(source)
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

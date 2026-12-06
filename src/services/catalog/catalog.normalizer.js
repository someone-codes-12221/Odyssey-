export function safeImageUrl(value) {
  if (!value) return "";
  try {
    const url = new URL(String(value));
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function cleanText(value) {
  return String(value ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
function yearFrom(value) {
  const match = String(value || "").match(/\d{4}/);
  return match ? Number(match[0]) : null;
}
function tmdbImage(path, size = "w500") {
  return path ? safeImageUrl("https://image.tmdb.org/t/p/" + size + path) : "";
}
const TMDB_GENRES = {
  movie: { 28:"Action",12:"Adventure",16:"Animation",35:"Comedy",80:"Crime",99:"Documentary",18:"Drama",10751:"Family",14:"Fantasy",36:"History",27:"Horror",10402:"Music",9648:"Mystery",10749:"Romance",878:"Science Fiction",10770:"TV Movie",53:"Thriller",10752:"War",37:"Western" },
  tv: { 10759:"Action & Adventure",16:"Animation",35:"Comedy",80:"Crime",99:"Documentary",18:"Drama",10751:"Family",10762:"Kids",9648:"Mystery",10763:"News",10764:"Reality",10765:"Sci-Fi & Fantasy",10766:"Soap",10767:"Talk",10768:"War & Politics",37:"Western" }
};

export function normalizeTmdb(item, kind, detailed = false) {
  const movie = kind === "movie";
  const title = item.title || item.name || "";
  const releaseDate = item.release_date || item.first_air_date || "";
  const credits = item.credits || {};
  const director = movie
    ? (credits.crew || []).find((person) => person.job === "Director")?.name
    : (item.created_by || []).map((person) => person.name).filter(Boolean).join(", ");
  const creators = director ? [director] : [];
  const genres = (item.genres || []).map((genre) => typeof genre === "string" ? genre : genre.name).filter(Boolean);
  if (!genres.length && Array.isArray(item.genre_ids)) genres.push(...item.genre_ids.map((id) => TMDB_GENRES[kind]?.[id] || "").filter(Boolean));
  return {
    externalId: String(item.id),
    provider: "tmdb",
    kind,
    title: cleanText(title),
    alternativeTitles: [item.original_title || item.original_name].filter((name) => name && name !== title),
    description: cleanText(item.overview),
    cover: tmdbImage(item.poster_path),
    backdrop: tmdbImage(item.backdrop_path, "w1280"),
    releaseDate,
    year: yearFrom(releaseDate),
    genres,
    creators,
    categoryMetadata: movie
      ? { runtime: item.runtime || null, productionCompanies: (item.production_companies || []).map((company) => company.name), originalLanguage: item.original_language || "" }
      : { totalSeasons: item.number_of_seasons || null, totalEpisodes: item.number_of_episodes || null, episodeRuntime: item.episode_run_time || [], seasons: (item.seasons || []).map((season) => ({ name: season.name, seasonNumber: season.season_number, episodeCount: season.episode_count, airDate: season.air_date })) },
    providerMetadata: { voteAverage: item.vote_average ?? null, voteCount: item.vote_count ?? null, status: item.status || "", originalLanguage: item.original_language || "" },
    sourceUrl: "https://www.themoviedb.org/" + (movie ? "movie/" : "tv/") + encodeURIComponent(item.id),
    sourceLabel: "TMDB",
    detailed
  };
}

export function normalizeAniList(item, kind, detailed = false) {
  const title = item.title || {};
  const preferred = title.english || title.romaji || title.native || title.userPreferred || "Untitled";
  const studios = item.studios?.nodes?.map((node) => node.name).filter(Boolean) || [];
  const staff = (item.staff?.edges || []).map((edge) => ({
    name: edge.node?.name?.full || "",
    role: edge.role || ""
  })).filter((person) => person.name);
  const authors = staff.filter((person) => /story|art|author|manga/i.test(person.role));
  const releaseDate = [item.startDate?.year, item.startDate?.month, item.startDate?.day].filter(Boolean).join("-");
  return {
    externalId: String(item.id),
    provider: "anilist",
    kind,
    title: cleanText(preferred),
    alternativeTitles: [title.romaji, title.english, title.native].filter((name) => name && name !== preferred).map(cleanText),
    description: cleanText(item.description),
    cover: safeImageUrl(item.coverImage?.extraLarge || item.coverImage?.large),
    backdrop: safeImageUrl(item.bannerImage),
    releaseDate,
    year: item.seasonYear || item.startDate?.year || null,
    genres: item.genres || [],
    creators: kind === "anime" ? studios : authors.map((person) => person.name),
    categoryMetadata: kind === "anime"
      ? { totalEpisodes: item.episodes || null, format: item.format || "", season: item.season || "", studios }
      : { totalChapters: item.chapters || null, totalVolumes: item.volumes || null, format: item.format || "", authors: authors.map((person) => person.name) },
    providerMetadata: { status: item.status || "", averageScore: item.averageScore ?? null, popularity: item.popularity ?? null, staff },
    sourceUrl: "https://anilist.co/" + (kind === "anime" ? "anime/" : "manga/") + encodeURIComponent(item.id),
    sourceLabel: "AniList",
    detailed
  };
}

export function normalizeGoogleBook(item, detailed = false) {
  const info = item.volumeInfo || {};
  const identifiers = (info.industryIdentifiers || []).map((entry) => ({ type: entry.type, identifier: entry.identifier }));
  const thumbnail = info.imageLinks?.extraLarge || info.imageLinks?.large || info.imageLinks?.medium || info.imageLinks?.thumbnail || "";
  const cover = safeImageUrl(thumbnail.replace(/^http:/i, "https:"));
  return {
    externalId: String(item.id),
    provider: "googlebooks",
    kind: "book",
    title: cleanText([info.title, info.subtitle].filter(Boolean).join(": ")),
    alternativeTitles: [],
    description: cleanText(info.description),
    cover,
    backdrop: "",
    releaseDate: info.publishedDate || "",
    year: yearFrom(info.publishedDate),
    genres: info.categories || [],
    creators: info.authors || [],
    categoryMetadata: { totalPages: info.pageCount || null, publisher: info.publisher || "", isbn: identifiers.find((entry) => entry.type === "ISBN_13")?.identifier || identifiers[0]?.identifier || "", identifiers, language: info.language || "" },
    providerMetadata: { averageRating: info.averageRating ?? null, ratingsCount: info.ratingsCount ?? null, printType: info.printType || "" },
    sourceUrl: "https://books.google.com/books?id=" + encodeURIComponent(item.id),
    sourceLabel: "Google Books",
    detailed
  };
}

export function normalizeRawg(item, detailed = false) {
  const creators = [
    ...(item.developers || []).map((person) => person.name),
    ...(item.publishers || []).map((person) => person.name)
  ].filter(Boolean);
  return {
    externalId: String(item.id),
    provider: "rawg",
    kind: "game",
    title: cleanText(item.name),
    alternativeTitles: [],
    description: cleanText(item.description_raw || item.description),
    cover: safeImageUrl(item.background_image),
    backdrop: safeImageUrl(item.background_image_additional),
    releaseDate: item.released || "",
    year: yearFrom(item.released),
    genres: (item.genres || []).map((genre) => genre.name).filter(Boolean),
    creators: [...new Set(creators)],
    categoryMetadata: {
      developer: (item.developers || []).map((person) => person.name).filter(Boolean).join(", "),
      publisher: (item.publishers || []).map((person) => person.name).filter(Boolean).join(", "),
      platform: (item.platforms || []).map((entry) => entry.platform?.name).filter(Boolean).join(", ")
    },
    providerMetadata: { rating: item.rating ?? null, ratingTop: item.rating_top ?? null, metacritic: item.metacritic ?? null, playtime: item.playtime ?? null, esrbRating: item.esrb_rating?.name || "" },
    sourceUrl: "https://rawg.io/games/" + encodeURIComponent(item.slug || item.id),
    sourceLabel: "RAWG",
    detailed
  };
}

export function withCatalogueMetadata(item) {
  return {
    ...item.categoryMetadata,
    catalogue: {
      provider: item.provider,
      externalId: item.externalId,
      alternativeTitles: item.alternativeTitles || [],
      releaseDate: item.releaseDate || "",
      backdrop: item.backdrop || "",
      sourceUrl: item.sourceUrl || "",
      sourceLabel: item.sourceLabel || "",
      providerMetadata: item.providerMetadata || {}
    }
  };
}

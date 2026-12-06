import { normalizeAniList } from "../catalog.normalizer.js";
import { CatalogRequestError } from "../config.js";

const ENDPOINT = "https://graphql.anilist.co";
const FIELDS = `
  id type isAdult
  title { romaji english native userPreferred }
  description(asHtml: false)
  coverImage { large extraLarge }
  bannerImage
  genres
  episodes chapters volumes
  startDate { year month day }
  season seasonYear format status
  averageScore popularity
  studios(isMain: true) { nodes { name } }
  staff(perPage: 8, sort: [RELEVANCE, ID]) { edges { role node { name { full } } } }
`;

async function request(query, variables, signal) {
  let response;
  try {
    response = await fetch(ENDPOINT, {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ query, variables })
    });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new CatalogRequestError("Could not reach AniList. Check your internet connection.");
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.errors?.length) {
    const message = body.errors?.[0]?.message || "AniList request failed.";
    throw new CatalogRequestError(message, response.status);
  }
  return body.data;
}

export async function searchAniList(kind, search, page = 1, signal) {
  const mediaType = kind === "anime" ? "ANIME" : "MANGA";
  const query = `query ($search: String, $type: MediaType, $page: Int, $perPage: Int) {
    Page(page: $page, perPage: $perPage) {
      pageInfo { currentPage hasNextPage total }
      media(search: $search, type: $type, isAdult: false, sort: SEARCH_MATCH) { ${FIELDS} }
    }
  }`;
  const data = await request(query, { search, type: mediaType, page, perPage: 20 }, signal);
  const pageInfo = data.Page.pageInfo;
  return { items: data.Page.media.map((item) => normalizeAniList(item, kind)), page: pageInfo.currentPage, hasMore: pageInfo.hasNextPage, total: pageInfo.total };
}

export async function getAniListDetail(kind, id, signal) {
  const query = `query ($id: Int) { Media(id: $id) { ${FIELDS} } }`;
  const data = await request(query, { id: Number(id) }, signal);
  if (!data.Media) throw new CatalogRequestError("This AniList entry could not be found.", 404);
  if (data.Media.isAdult) throw new CatalogRequestError("This entry is marked for adult audiences and is hidden in ODYSSEY.", 403);
  return normalizeAniList(data.Media, kind, true);
}

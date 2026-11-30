import { DEPTHS_ROUTE, SHADES_ROUTE, MEMORY_ROUTE, REMAINING_ROUTE, regionExploration } from './region-explorations.js';

// A camera bookmark is not a visit, a completed story or a chosen external link.
// Stable view IDs survive camera reordering. Unknown places/views never travel.
export const CHAPTER_BOOKMARK_KEY = 'hadesrealm.chapter-bookmarks.v1';
export const CHAPTER_ROUTES = Object.freeze({ depths: DEPTHS_ROUTE, shades: SHADES_ROUTE, memory: MEMORY_ROUTE, remaining: REMAINING_ROUTE });
const owns = (object, key) => object && Object.hasOwn(object, key);
export const chapterForPlace = id => Object.keys(CHAPTER_ROUTES).find(chapter => CHAPTER_ROUTES[chapter].includes(id)) || null;

export function normalizeChapterBookmarks(value) {
  const state = { version: 1, bookmarks: {} };
  if (!value || Array.isArray(value) || value.version !== 1 || !value.bookmarks || Array.isArray(value.bookmarks)) return state;
  for (const [chapter, route] of Object.entries(CHAPTER_ROUTES)) {
    if (!owns(value.bookmarks, chapter)) continue;
    const bookmark = value.bookmarks[chapter];
    if (!bookmark || Array.isArray(bookmark) || !route.includes(bookmark.regionId)) continue;
    const views = regionExploration(bookmark.regionId)?.views;
    if (views ? !views.some(view => view.id === bookmark.viewId) : bookmark.viewId !== null) continue;
    state.bookmarks[chapter] = { regionId: bookmark.regionId, viewId: bookmark.viewId };
  }
  return state;
}

export function resolveChapterBookmark(state, chapter) {
  if (!owns(CHAPTER_ROUTES, chapter)) return null;
  const bookmark = normalizeChapterBookmarks(state).bookmarks[chapter];
  if (!bookmark) return null;
  const views = regionExploration(bookmark.regionId)?.views;
  return { ...bookmark, index: views ? views.findIndex(view => view.id === bookmark.viewId) : null };
}

export function createChapterBookmarks({ storage = null, key = CHAPTER_BOOKMARK_KEY } = {}) {
  let state = normalizeChapterBookmarks(null), activeStorage = storage;
  function refresh() {
    if (activeStorage) {
      let serialized;
      try { serialized = activeStorage.getItem(key); } catch { activeStorage = null; return normalizeChapterBookmarks(state); }
      try { state = normalizeChapterBookmarks(JSON.parse(serialized)); } catch { state = normalizeChapterBookmarks(null); }
    }
    return normalizeChapterBookmarks(state);
  }
  refresh();
  return {
    get: chapter => resolveChapterBookmark(state, chapter),
    getState: () => normalizeChapterBookmarks(state),
    refresh,
    remember(regionId, index = 0) {
      const chapter = chapterForPlace(regionId), views = regionExploration(regionId)?.views;
      if (!chapter || (views && (!Number.isInteger(index) || !views[index]))) return false;
      const bookmark = { regionId, viewId: views ? views[index].id : null };
      refresh();
      const previous = state.bookmarks[chapter];
      if (previous?.regionId === bookmark.regionId && previous.viewId === bookmark.viewId) return false;
      state.bookmarks[chapter] = bookmark;
      if (activeStorage) try { activeStorage.setItem(key, JSON.stringify(state)); } catch { activeStorage = null; }
      return true;
    },
    clear() {
      state = normalizeChapterBookmarks(null);
      if (activeStorage) try { activeStorage.removeItem(key); } catch { activeStorage = null; }
    },
  };
}

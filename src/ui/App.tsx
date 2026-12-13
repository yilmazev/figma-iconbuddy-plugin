import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import collectionsData from "../data/collections.json"
import {
  buildRecommendedOrderMap,
  partitionLibraryBrowse,
  searchLibraries,
  type LibraryBrowseView
} from "../lib/collectionList"
import {
  readFavoriteLibraries,
  toggleFavoriteLibrary
} from "../lib/favorites"
import {
  markDownloadedLibrary,
  syncDownloadedLibrariesFromIdb
} from "../lib/downloadedLibraries"
import {
  readHiddenLibraries,
  toggleHiddenLibrary
} from "../lib/hiddenLibraries"
import {
  cancelLibraryDownload,
  ensureLibraryDownload,
  getActiveLibraryDownloads,
  getAggregateDownloadProgress,
  getLibraryDownloadJob,
  onLibraryDownloadSettled,
  subscribeLibraryDownloads
} from "../lib/libraryDownloadManager"
import { getSessionLibraryIcons } from "../lib/localIconSearch"
import { isIndexedDbAvailable } from "../lib/offline/db"
import { matchesIconQuery } from "../lib/offline/search"
import {
  getCollectionMeta,
  getStoredIcon,
  isCollectionDownloaded,
  listDownloadedCollectionIds,
  listDownloadedCollectionIdsFromIdb
} from "../lib/offline/storage"
import {
  buildIconStyleTabs,
  createIconStyleContext,
  iconMatchesStyleTab,
  pickDefaultStyleTab,
  shouldShowIconStyleTabs,
  type IconStyleTab,
  type IconStyleTabKey
} from "../lib/iconStyleVariants"
import { compileSearchQuery, scoreSearchMatch } from "../lib/searchText"
import type { Collection, IconHit } from "../types/icon"
import ActiveDownloadsMenu from "./components/ActiveDownloadsMenu"
import FavoriteButton from "./components/FavoriteButton"
import HideLibraryButton from "./components/HideLibraryButton"
import IconGrid from "./components/IconGrid"
import IconStyleTabs from "./components/IconStyleTabs"
import LibraryBrowseBar from "./components/LibraryBrowseBar"
import LibraryBrowseToolbar from "./components/LibraryBrowseToolbar"
import LibraryCard from "./components/LibraryCard"
import LibrarySection from "./components/LibrarySection"
import IconArrowLeft from "../icons/mage/arrow-left.svg?react"
import IconSlot from "../icons/IconSlot"
import SearchBar from "./components/SearchBar"

const collections = collectionsData as Collection[]
const collectionByKey = new Map(collections.map((c) => [c.key, c]))
const recommendedOrderMap = buildRecommendedOrderMap(collections)
const HITS_PER_PAGE = 48
const EMPTY_STYLE_TABS: IconStyleTab[] = []

async function postInsertIcon(hit: IconHit) {
  let svgContent = hit.svgContent
  if (!svgContent) {
    const stored = await getStoredIcon(hit.collectionId, hit.slug)
    svgContent = stored?.svgContent
  }

  parent.postMessage(
    {
      pluginMessage: {
        type: "insert-icon",
        payload: {
          collectionId: hit.collectionId,
          slug: hit.slug,
          title: hit.title,
          svgContent
        }
      }
    },
    "*"
  )
}

export default function App() {
  const [query, setQuery] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null)
  const [libraryIcons, setLibraryIcons] = useState<IconHit[] | null>(null)
  const [libraryLoadError, setLibraryLoadError] = useState<string | null>(null)
  const [page, setPage] = useState(0)
  const [loadingMore, setLoadingMore] = useState(false)
  const [browseMode, setBrowseMode] = useState(false)
  const [savedLocally, setSavedLocally] = useState(false)
  const [savedCount, setSavedCount] = useState(0)
  const [downloadedKeys, setDownloadedKeys] = useState<string[]>([])
  const [libraryListKey, setLibraryListKey] = useState(0)
  const [favoriteKeys, setFavoriteKeys] = useState<string[]>(() => readFavoriteLibraries())
  const [hiddenKeys, setHiddenKeys] = useState<string[]>(() => readHiddenLibraries())
  const [browseView, setBrowseView] = useState<LibraryBrowseView>("default")
  const [idbAvailable] = useState(() => isIndexedDbAvailable())
  const [iconStyleTab, setIconStyleTab] = useState<IconStyleTabKey>("default")
  const iconScrollRef = useRef<HTMLDivElement>(null)
  const lastStyleCollectionRef = useRef<string | null>(null)

  const activeDownloads = useSyncExternalStore(
    subscribeLibraryDownloads,
    getActiveLibraryDownloads,
    getActiveLibraryDownloads
  )
  const aggregateDownloadProgress = useSyncExternalStore(
    subscribeLibraryDownloads,
    getAggregateDownloadProgress,
    getAggregateDownloadProgress
  )

  const hiddenSet = useMemo(() => new Set(hiddenKeys), [hiddenKeys])
  const inLibraryBrowse = browseMode && Boolean(selectedCollectionId)

  const activeJobForLibrary = selectedCollectionId
    ? getLibraryDownloadJob(selectedCollectionId)
    : undefined

  const libraryLoading = Boolean(activeJobForLibrary)
  const libraryLoadProgress = activeJobForLibrary
    ? { current: activeJobForLibrary.current, total: activeJobForLibrary.total }
    : null

  const refreshDownloadedKeys = useCallback(async () => {
    const ids = await listDownloadedCollectionIds()
    setDownloadedKeys(ids)
    setLibraryListKey((k) => k + 1)
  }, [])

  useEffect(() => {
    void (async () => {
      if (idbAvailable) {
        const idbKeys = await listDownloadedCollectionIdsFromIdb()
        await syncDownloadedLibrariesFromIdb(idbKeys)
      }
      await refreshDownloadedKeys()
    })()
  }, [idbAvailable, refreshDownloadedKeys])

  useEffect(() => {
    return onLibraryDownloadSettled(() => {
      void refreshDownloadedKeys()
    })
  }, [refreshDownloadedKeys])

  const libraryLists = useMemo(
    () =>
      partitionLibraryBrowse({
        collections,
        favoriteKeys,
        hiddenKeys,
        downloadedKeys,
        browseView,
        sort: "recommended",
        recommendedOrderMap
      }),
    [favoriteKeys, hiddenKeys, downloadedKeys, browseView]
  )

  const librarySearchHits = useMemo(() => {
    if (!debouncedQuery || inLibraryBrowse) return []
    return searchLibraries(collections, debouncedQuery, {
      hiddenKeys,
      favoriteKeys,
      downloadedKeys,
      browseView
    })
  }, [debouncedQuery, inLibraryBrowse, hiddenKeys, favoriteKeys, downloadedKeys, browseView])

  const searchPlaceholder = inLibraryBrowse
    ? "Search icons in this library…"
    : "Search libraries…"

  const handleToggleFavorite = (key: string) => {
    setFavoriteKeys((prev) => toggleFavoriteLibrary(key, prev))
  }

  const handleToggleHidden = (key: string) => {
    const willHide = !hiddenKeys.includes(key)
    setHiddenKeys((prev) => toggleHiddenLibrary(key, prev))
    if (willHide && selectedCollectionId === key) {
      setSelectedCollectionId(null)
      setBrowseMode(false)
      setLibraryIcons(null)
    }
  }

  const handleCancelDownload = useCallback(
    (collectionId: string) => {
      void cancelLibraryDownload(collectionId).then(() => {
        if (selectedCollectionId === collectionId) {
          setLibraryIcons(null)
          setLibraryLoadError(null)
        }
        void refreshDownloadedKeys()
      })
    },
    [selectedCollectionId, refreshDownloadedKeys]
  )

  const selectedCollection = selectedCollectionId
    ? collections.find((c) => c.key === selectedCollectionId)
    : undefined

  const flushDebouncedSearch = useCallback(() => {
    setDebouncedQuery(query.trim())
  }, [query])

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 250)
    return () => window.clearTimeout(timer)
  }, [query])

  useEffect(() => {
    setPage(0)
  }, [debouncedQuery, selectedCollectionId, iconStyleTab])

  const librarySlugs = useMemo(
    () => (libraryIcons?.length ? libraryIcons.map((hit) => hit.slug) : []),
    [libraryIcons]
  )

  const iconStyleContext = useMemo(
    () => (librarySlugs.length ? createIconStyleContext(librarySlugs) : undefined),
    [librarySlugs]
  )

  const iconStyleTabs = useMemo(() => {
    if (!librarySlugs.length) return EMPTY_STYLE_TABS
    return buildIconStyleTabs(librarySlugs)
  }, [librarySlugs])

  const showIconStyleTabs = shouldShowIconStyleTabs(iconStyleTabs)

  useEffect(() => {
    if (!selectedCollectionId) {
      lastStyleCollectionRef.current = null
      return
    }

    const collectionChanged = lastStyleCollectionRef.current !== selectedCollectionId
    lastStyleCollectionRef.current = selectedCollectionId

    if (iconStyleTabs.length === 0) {
      if (collectionChanged) setIconStyleTab("default")
      return
    }

    setIconStyleTab((current) => {
      const keys = iconStyleTabs.map((tab) => tab.key)
      if (collectionChanged) {
        return pickDefaultStyleTab(iconStyleTabs)
      }
      return keys.includes(current) ? current : pickDefaultStyleTab(iconStyleTabs)
    })
  }, [selectedCollectionId, iconStyleTabs])

  const refreshSavedStatus = useCallback(async (collectionId: string | null) => {
    if (!collectionId || !idbAvailable) {
      setSavedLocally(false)
      setSavedCount(0)
      return
    }
    const ready = await isCollectionDownloaded(collectionId)
    setSavedLocally(ready)
    if (ready) {
      const meta = await getCollectionMeta(collectionId)
      setSavedCount(meta?.iconCount ?? 0)
    } else {
      setSavedCount(0)
    }
  }, [idbAvailable])

  useEffect(() => {
    void refreshSavedStatus(selectedCollectionId)
  }, [selectedCollectionId, refreshSavedStatus, downloadedKeys])

  useEffect(() => {
    if (!selectedCollectionId || !browseMode) {
      return
    }

    const collectionId = selectedCollectionId
    const collectionName = collectionByKey.get(collectionId)?.name ?? collectionId
    const cached = getSessionLibraryIcons(collectionId)
    if (cached?.length) {
      setLibraryIcons(cached)
    } else {
      setLibraryIcons(null)
    }
    setLibraryLoadError(null)

    void ensureLibraryDownload(collectionId, collectionName)
      .then((icons) => {
        setLibraryIcons(icons)
        if (icons.length > 0) markDownloadedLibrary(collectionId)
        void refreshSavedStatus(collectionId)
        void refreshDownloadedKeys()
      })
      .catch((error) => {
        if (error instanceof DOMException && error.name === "AbortError") {
          setLibraryIcons(null)
          return
        }
        console.error("library load failed", error)
        setLibraryLoadError("Could not load this library")
        setLibraryIcons([])
      })

  }, [selectedCollectionId, browseMode, refreshSavedStatus])

  const iconSearchCompiled = useMemo(
    () => compileSearchQuery(debouncedQuery),
    [debouncedQuery]
  )

  const filteredIcons = useMemo(() => {
    if (!libraryIcons) return []
    const byStyle =
      showIconStyleTabs
        ? libraryIcons.filter((hit) => iconMatchesStyleTab(hit.slug, iconStyleTab, iconStyleContext))
        : libraryIcons
    if (!iconSearchCompiled.raw) {
      return [...byStyle].sort((a, b) => a.title.localeCompare(b.title, "en"))
    }
    const pool = byStyle.filter((hit) => matchesIconQuery(hit, debouncedQuery))
    return pool.sort((a, b) => {
      const hayA = `${a.title} ${a.slug} ${a.collection}`
      const hayB = `${b.title} ${b.slug} ${b.collection}`
      const sa = scoreSearchMatch(hayA, iconSearchCompiled)
      const sb = scoreSearchMatch(hayB, iconSearchCompiled)
      if (sb !== sa) return sb - sa
      return a.title.localeCompare(b.title, "en")
    })
  }, [libraryIcons, debouncedQuery, iconSearchCompiled, showIconStyleTabs, iconStyleTab, iconStyleContext])

  const nbPages = Math.ceil(filteredIcons.length / HITS_PER_PAGE)

  const displayedHits = useMemo(
    () => filteredIcons.slice(0, (page + 1) * HITS_PER_PAGE),
    [filteredIcons, page]
  )

  const loadMoreIcons = useCallback(() => {
    if (page + 1 >= nbPages || loadingMore || libraryLoading) return
    setLoadingMore(true)
    setPage((p) => p + 1)
    window.requestAnimationFrame(() => setLoadingMore(false))
  }, [page, nbPages, loadingMore, libraryLoading])

  const handleSelectCollection = (key: string) => {
    if (hiddenSet.has(key) && browseView === "default") return
    setSelectedCollectionId(key)
    setBrowseMode(true)
    setQuery("")
    setDebouncedQuery("")
    setPage(0)
  }

  const handleBackFromLibrary = () => {
    setSelectedCollectionId(null)
    setBrowseMode(false)
    setQuery("")
    setDebouncedQuery("")
    setLibraryIcons(null)
    setPage(0)
    void refreshDownloadedKeys()
  }

  const showLibraryPanel = inLibraryBrowse
  const showLibrarySearchPanel = Boolean(debouncedQuery) && !inLibraryBrowse
  const showHomeLibraries = !showLibraryPanel && !showLibrarySearchPanel

  const gridLoading = libraryLoading && !libraryIcons?.length
  const gridEmpty = !gridLoading && libraryIcons !== null && displayedHits.length === 0

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 p-3">
      <header className="relative flex min-h-8 items-center justify-center">
        {inLibraryBrowse ? (
          <div className="absolute left-0 top-1/2 flex -translate-y-1/2 items-center">
            <button
              type="button"
              aria-label="Back to libraries"
              onClick={handleBackFromLibrary}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-neutral-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <IconSlot icon={IconArrowLeft} size={20} />
            </button>
          </div>
        ) : null}
        <h1 className="w-full truncate px-16 text-center text-base font-semibold tracking-tight text-white">
          {inLibraryBrowse && selectedCollection ? selectedCollection.name : "IconBuddy"}
        </h1>
        {inLibraryBrowse && selectedCollection ? (
          <div className="absolute right-0 top-1/2 flex -translate-y-1/2 items-center">
            <FavoriteButton
              active={favoriteKeys.includes(selectedCollection.key)}
              onToggle={() => handleToggleFavorite(selectedCollection.key)}
            />
            <HideLibraryButton
              hidden={hiddenKeys.includes(selectedCollection.key)}
              onToggle={() => handleToggleHidden(selectedCollection.key)}
            />
          </div>
        ) : (
          <div className="absolute right-0 top-1/2 -translate-y-1/2">
            <ActiveDownloadsMenu
              jobs={activeDownloads}
              progress={aggregateDownloadProgress}
              onCancel={handleCancelDownload}
            />
          </div>
        )}
      </header>

      <SearchBar
        value={query}
        onChange={setQuery}
        onCommit={flushDebouncedSearch}
        placeholder={searchPlaceholder}
      />

      {showLibraryPanel && (
        <div ref={iconScrollRef} className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex flex-col gap-3 pb-2">
            {selectedCollection && (
              <LibraryBrowseBar
                libraryLoading={libraryLoading}
                libraryLoadProgress={libraryLoadProgress}
                savedLocally={savedLocally}
                savedCount={savedCount}
              />
            )}
            {libraryLoadError && (
              <p className="text-center text-sm text-red-400/90">{libraryLoadError}</p>
            )}
            {showIconStyleTabs && (
              <IconStyleTabs
                tabs={iconStyleTabs}
                value={iconStyleTab}
                onChange={setIconStyleTab}
              />
            )}
            <IconGrid
              hits={displayedHits}
              loading={gridLoading}
              loadingMessage="Loading library…"
              emptyMessage={
                gridEmpty
                  ? debouncedQuery
                    ? "No icons match your search"
                    : "No icons in this library"
                  : undefined
              }
              onSelect={(hit) => void postInsertIcon(hit)}
              hasMore={page + 1 < nbPages}
              loadingMore={loadingMore}
              scrollRootRef={iconScrollRef}
              onLoadMore={loadMoreIcons}
            />
          </div>
        </div>
      )}

      {showLibrarySearchPanel && (
        <div className="min-h-0 flex-1 overflow-y-auto pb-4">
          {librarySearchHits.length === 0 ? (
            <p className="py-6 text-center text-sm text-neutral-500">No libraries match your search</p>
          ) : (
            <div className="grid grid-cols-1 gap-2">
              {librarySearchHits.map((collection) => (
                <LibraryCard
                  key={collection.key}
                  collection={collection}
                  selected={false}
                  favorited={favoriteKeys.includes(collection.key)}
                  hidden={hiddenKeys.includes(collection.key)}
                  savedOnDevice={downloadedKeys.includes(collection.key)}
                  onToggleFavorite={handleToggleFavorite}
                  onToggleHidden={handleToggleHidden}
                  onSelectCollection={handleSelectCollection}
                  onSelectIcon={(hit) => void postInsertIcon(hit)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {showHomeLibraries && (
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          <LibraryBrowseToolbar
            browseView={browseView}
            onBrowseViewChange={setBrowseView}
          />
          <LibrarySection
            key={libraryListKey}
            downloaded={libraryLists.downloaded}
            favorites={libraryLists.favorites}
            libraries={libraryLists.libraries}
            singleTitle={libraryLists.singleTitle}
            favoriteKeys={favoriteKeys}
            hiddenKeys={hiddenKeys}
            selectedKey={selectedCollectionId}
            downloadedKeys={downloadedKeys}
            onToggleFavorite={handleToggleFavorite}
            onToggleHidden={handleToggleHidden}
            onSelectCollection={handleSelectCollection}
            onSelectIcon={(hit) => void postInsertIcon(hit)}
          />
        </div>
      )}
    </div>
  )
}
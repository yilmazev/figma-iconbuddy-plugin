import { useCallback, useEffect, useMemo, useRef, useState } from "react"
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
  readHiddenLibraries,
  toggleHiddenLibrary
} from "../lib/hiddenLibraries"
import { matchesIconQuery } from "../lib/offline/search"
import { compileSearchQuery, scoreSearchMatch } from "../lib/searchText"
import {
  clearCollectionIconCache,
  loadLibrarySessionWithSvgs
} from "../lib/localIconSearch"
import { downloadCollectionOffline } from "../lib/offline/download"
import { isIndexedDbAvailable } from "../lib/offline/db"
import {
  getCollectionMeta,
  getStoredIcon,
  isCollectionDownloaded
} from "../lib/offline/storage"
import type { Collection, DownloadProgress, IconHit } from "../types/icon"
import IconGrid from "./components/IconGrid"
import LibraryBrowseToolbar from "./components/LibraryBrowseToolbar"
import LibraryCard from "./components/LibraryCard"
import LibraryDownloadBar from "./components/LibraryDownloadBar"
import LibrarySection from "./components/LibrarySection"
import IconArrowLeft from "../icons/mage/arrow-left.svg?react"
import IconSlot from "../icons/IconSlot"
import SearchBar from "./components/SearchBar"

const collections = collectionsData as Collection[]
const recommendedOrderMap = buildRecommendedOrderMap(collections)
const HITS_PER_PAGE = 48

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
  const [libraryLoading, setLibraryLoading] = useState(false)
  const [libraryLoadProgress, setLibraryLoadProgress] = useState<{ current: number; total: number } | null>(null)
  const [page, setPage] = useState(0)
  const [loadingMore, setLoadingMore] = useState(false)
  const [browseMode, setBrowseMode] = useState(false)
  const [offlineReady, setOfflineReady] = useState(false)
  const [offlineCount, setOfflineCount] = useState(0)
  const [downloading, setDownloading] = useState(false)
  const [downloadProgress, setDownloadProgress] = useState<DownloadProgress | null>(null)
  const [libraryListKey, setLibraryListKey] = useState(0)
  const [favoriteKeys, setFavoriteKeys] = useState<string[]>(() => readFavoriteLibraries())
  const [hiddenKeys, setHiddenKeys] = useState<string[]>(() => readHiddenLibraries())
  const [browseView, setBrowseView] = useState<LibraryBrowseView>("default")
  const [idbAvailable] = useState(() => isIndexedDbAvailable())
  const downloadAbort = useRef<AbortController | null>(null)
  const libraryLoadAbort = useRef<AbortController | null>(null)
  const iconScrollRef = useRef<HTMLDivElement>(null)

  const hiddenSet = useMemo(() => new Set(hiddenKeys), [hiddenKeys])
  const inLibraryBrowse = browseMode && Boolean(selectedCollectionId)

  const libraryLists = useMemo(
    () =>
      partitionLibraryBrowse({
        collections,
        favoriteKeys,
        hiddenKeys,
        browseView,
        sort: "recommended",
        recommendedOrderMap
      }),
    [favoriteKeys, hiddenKeys, browseView]
  )

  const librarySearchHits = useMemo(() => {
    if (!debouncedQuery || inLibraryBrowse) return []
    return searchLibraries(collections, debouncedQuery, {
      hiddenKeys,
      favoriteKeys,
      browseView
    })
  }, [debouncedQuery, inLibraryBrowse, hiddenKeys, favoriteKeys, browseView])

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
  }, [debouncedQuery, selectedCollectionId])

  const refreshOfflineStatus = useCallback(async (collectionId: string | null) => {
    if (!collectionId || !idbAvailable) {
      setOfflineReady(false)
      setOfflineCount(0)
      return
    }
    const ready = await isCollectionDownloaded(collectionId)
    setOfflineReady(ready)
    if (ready) {
      const meta = await getCollectionMeta(collectionId)
      setOfflineCount(meta?.iconCount ?? 0)
    } else {
      setOfflineCount(0)
    }
  }, [idbAvailable])

  useEffect(() => {
    void refreshOfflineStatus(selectedCollectionId)
  }, [selectedCollectionId, refreshOfflineStatus])

  useEffect(() => {
    if (!selectedCollectionId || !browseMode) {
      libraryLoadAbort.current?.abort()
      setLibraryIcons(null)
      setLibraryLoadError(null)
      setLibraryLoading(false)
      setLibraryLoadProgress(null)
      return
    }

    libraryLoadAbort.current?.abort()
    const controller = new AbortController()
    libraryLoadAbort.current = controller

    setLibraryIcons(null)
    setLibraryLoadError(null)
    setLibraryLoading(true)
    setLibraryLoadProgress({ current: 0, total: 0 })

    void loadLibrarySessionWithSvgs({
      collectionId: selectedCollectionId,
      signal: controller.signal,
      onProgress: (current, total) => setLibraryLoadProgress({ current, total })
    })
      .then((icons) => {
        if (controller.signal.aborted) return
        setLibraryIcons(icons)
      })
      .catch((error) => {
        if (error instanceof DOMException && error.name === "AbortError") return
        console.error("library load failed", error)
        setLibraryLoadError("Could not load this library")
        setLibraryIcons([])
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLibraryLoading(false)
        }
      })

    return () => controller.abort()
  }, [selectedCollectionId, browseMode])

  const iconSearchCompiled = useMemo(
    () => compileSearchQuery(debouncedQuery),
    [debouncedQuery]
  )

  const filteredIcons = useMemo(() => {
    if (!libraryIcons) return []
    if (!iconSearchCompiled.raw) {
      return [...libraryIcons].sort((a, b) => a.title.localeCompare(b.title, "en"))
    }
    const pool = libraryIcons.filter((hit) => matchesIconQuery(hit, debouncedQuery))
    return pool.sort((a, b) => {
      const hayA = `${a.title} ${a.slug} ${a.collection}`
      const hayB = `${b.title} ${b.slug} ${b.collection}`
      const sa = scoreSearchMatch(hayA, iconSearchCompiled)
      const sb = scoreSearchMatch(hayB, iconSearchCompiled)
      if (sb !== sa) return sb - sa
      return a.title.localeCompare(b.title, "en")
    })
  }, [libraryIcons, debouncedQuery, iconSearchCompiled])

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
    libraryLoadAbort.current?.abort()
    setSelectedCollectionId(null)
    setBrowseMode(false)
    setQuery("")
    setDebouncedQuery("")
    setLibraryIcons(null)
    setPage(0)
  }

  const handleDownload = async () => {
    if (!selectedCollectionId || !selectedCollection || downloading || !idbAvailable) return

    downloadAbort.current?.abort()
    const controller = new AbortController()
    downloadAbort.current = controller

    setDownloading(true)
    setDownloadProgress({ phase: "listing", current: 0, total: 0 })

    try {
      const count = await downloadCollectionOffline({
        collectionId: selectedCollectionId,
        collectionName: selectedCollection.name,
        signal: controller.signal,
        onProgress: setDownloadProgress
      })
      clearCollectionIconCache(selectedCollectionId)
      setOfflineCount(count)
      setOfflineReady(count > 0)
      setLibraryListKey((k) => k + 1)
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return
      console.error("download failed", error)
    } finally {
      setDownloading(false)
      setDownloadProgress(null)
      downloadAbort.current = null
    }
  }

  const showLibraryPanel = inLibraryBrowse
  const showLibrarySearchPanel = Boolean(debouncedQuery) && !inLibraryBrowse
  const showHomeLibraries = !showLibraryPanel && !showLibrarySearchPanel

  const gridLoading = libraryLoading && !libraryIcons?.length
  const gridEmpty = !gridLoading && libraryIcons !== null && displayedHits.length === 0

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 p-3">
      <header className="flex min-w-0 items-center gap-2">
        {inLibraryBrowse && (
          <button
            type="button"
            aria-label="Back to libraries"
            onClick={handleBackFromLibrary}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-neutral-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <IconSlot icon={IconArrowLeft} size={20} />
          </button>
        )}
        <h1 className="min-w-0 truncate text-base font-semibold tracking-tight text-white">
          {inLibraryBrowse && selectedCollection ? selectedCollection.name : "IconBuddy"}
        </h1>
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
              <LibraryDownloadBar
                collectionName={selectedCollection.name}
                offlineReady={offlineReady}
                offlineCount={offlineCount}
                downloading={downloading}
                progress={downloadProgress}
                libraryLoading={libraryLoading}
                libraryLoadProgress={libraryLoadProgress}
                offlineStorageAvailable={idbAvailable}
                favorited={favoriteKeys.includes(selectedCollection.key)}
                hidden={hiddenKeys.includes(selectedCollection.key)}
                onToggleFavorite={() => handleToggleFavorite(selectedCollection.key)}
                onToggleHidden={() => handleToggleHidden(selectedCollection.key)}
                onDownload={() => void handleDownload()}
              />
            )}
            {libraryLoadError && (
              <p className="text-center text-sm text-red-400/90">{libraryLoadError}</p>
            )}
            <IconGrid
              hits={displayedHits}
              loading={gridLoading}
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
            favorites={libraryLists.favorites}
            libraries={libraryLists.libraries}
            singleTitle={libraryLists.singleTitle}
            favoriteKeys={favoriteKeys}
            hiddenKeys={hiddenKeys}
            selectedKey={selectedCollectionId}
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
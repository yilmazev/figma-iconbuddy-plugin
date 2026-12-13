import type { Collection, IconHit } from "../../types/icon"
import LibraryCard from "./LibraryCard"

type LibrarySectionProps = {
  downloaded: Collection[]
  favorites: Collection[]
  libraries: Collection[]
  singleTitle?: string
  favoriteKeys: string[]
  hiddenKeys: string[]
  selectedKey: string | null
  downloadedKeys: string[]
  onToggleFavorite: (key: string) => void
  onToggleHidden: (key: string) => void
  onSelectCollection: (key: string) => void
  onSelectIcon: (hit: IconHit) => void
}

function LibraryList({
  title,
  items,
  favoriteKeys,
  hiddenKeys,
  selectedKey,
  downloadedKeys,
  onToggleFavorite,
  onToggleHidden,
  onSelectCollection,
  onSelectIcon
}: {
  title: string
  items: Collection[]
  favoriteKeys: string[]
  hiddenKeys: string[]
  selectedKey: string | null
  downloadedKeys: string[]
  onToggleFavorite: (key: string) => void
  onToggleHidden: (key: string) => void
  onSelectCollection: (key: string) => void
  onSelectIcon: (hit: IconHit) => void
}) {
  if (items.length === 0) return null

  return (
    <div className="space-y-2">
      <h2 className="px-0.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
        {title}
      </h2>
      <div className="grid grid-cols-1 gap-2">
        {items.map((collection) => (
          <LibraryCard
            key={collection.key}
            collection={collection}
            selected={selectedKey === collection.key}
            favorited={favoriteKeys.includes(collection.key)}
            hidden={hiddenKeys.includes(collection.key)}
            savedOnDevice={downloadedKeys.includes(collection.key)}
            onToggleFavorite={onToggleFavorite}
            onToggleHidden={onToggleHidden}
            onSelectCollection={onSelectCollection}
            onSelectIcon={onSelectIcon}
          />
        ))}
      </div>
    </div>
  )
}

export default function LibrarySection({
  downloaded,
  favorites,
  libraries,
  singleTitle,
  favoriteKeys,
  hiddenKeys,
  selectedKey,
  downloadedKeys,
  onToggleFavorite,
  onToggleHidden,
  onSelectCollection,
  onSelectIcon
}: LibrarySectionProps) {
  if (singleTitle) {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-4">
        {favorites.length === 0 && (
          <p className="py-8 text-center text-sm text-neutral-500">
            {singleTitle === "Downloaded"
              ? "No downloaded libraries yet. Open a library and wait for it to finish saving."
              : `No libraries in ${singleTitle.toLowerCase()}.`}
          </p>
        )}
        <LibraryList
          title={singleTitle}
          items={favorites}
          favoriteKeys={favoriteKeys}
          hiddenKeys={hiddenKeys}
          selectedKey={selectedKey}
          downloadedKeys={downloadedKeys}
          onToggleFavorite={onToggleFavorite}
          onToggleHidden={onToggleHidden}
          onSelectCollection={onSelectCollection}
          onSelectIcon={onSelectIcon}
        />
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-4">
      <LibraryList
        title="Downloaded"
        items={downloaded}
        favoriteKeys={favoriteKeys}
        hiddenKeys={hiddenKeys}
        selectedKey={selectedKey}
        downloadedKeys={downloadedKeys}
        onToggleFavorite={onToggleFavorite}
        onToggleHidden={onToggleHidden}
        onSelectCollection={onSelectCollection}
        onSelectIcon={onSelectIcon}
      />
      <LibraryList
        title="Favorites"
        items={favorites}
        favoriteKeys={favoriteKeys}
        hiddenKeys={hiddenKeys}
        selectedKey={selectedKey}
        downloadedKeys={downloadedKeys}
        onToggleFavorite={onToggleFavorite}
        onToggleHidden={onToggleHidden}
        onSelectCollection={onSelectCollection}
        onSelectIcon={onSelectIcon}
      />
      <LibraryList
        title={favorites.length > 0 ? "Libraries" : "Icon libraries"}
        items={libraries}
        favoriteKeys={favoriteKeys}
        hiddenKeys={hiddenKeys}
        selectedKey={selectedKey}
        downloadedKeys={downloadedKeys}
        onToggleFavorite={onToggleFavorite}
        onToggleHidden={onToggleHidden}
        onSelectCollection={onSelectCollection}
        onSelectIcon={onSelectIcon}
      />
    </div>
  )
}
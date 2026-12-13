import type { LibraryBrowseView } from "../../lib/collectionList"

type LibraryBrowseToolbarProps = {
  browseView: LibraryBrowseView
  onBrowseViewChange: (view: LibraryBrowseView) => void
}

function chipClass(active: boolean): string {
  return `rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${active ? "bg-white text-stone-900" : "bg-white/10 text-neutral-300 hover:bg-white/15"
    }`
}

export default function LibraryBrowseToolbar({
  browseView,
  onBrowseViewChange
}: LibraryBrowseToolbarProps) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <button
        type="button"
        className={chipClass(browseView === "downloaded")}
        onClick={() =>
          onBrowseViewChange(browseView === "downloaded" ? "default" : "downloaded")
        }
      >
        Downloaded
      </button>
      <button
        type="button"
        className={chipClass(browseView === "favorites")}
        onClick={() =>
          onBrowseViewChange(browseView === "favorites" ? "default" : "favorites")
        }
      >
        My favorites
      </button>
      <button
        type="button"
        className={chipClass(browseView === "hidden")}
        onClick={() =>
          onBrowseViewChange(browseView === "hidden" ? "default" : "hidden")
        }
      >
        Show hidden
      </button>
    </div>
  )
}
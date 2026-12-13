import { useEffect, useRef, useState } from "react"
import type { LibraryDownloadJob } from "../../lib/libraryDownloadManager"
import IconDownload from "../../icons/mage/download.svg?react"
import IconMultiply from "../../icons/mage/multiply.svg?react"
import IconSlot from "../../icons/IconSlot"
import CircularProgressRing from "./CircularProgressRing"

type ActiveDownloadsMenuProps = {
  jobs: LibraryDownloadJob[]
  progress: number
  onCancel: (collectionId: string) => void
}

function jobPercent(job: LibraryDownloadJob): number {
  if (job.total <= 0) return 0
  return Math.min(100, Math.round((job.current / job.total) * 100))
}

function phaseLabel(phase: LibraryDownloadJob["phase"]): string {
  if (phase === "listing") return "Listing icons"
  if (phase === "saving") return "Saving locally"
  return "Fetching SVGs"
}

export default function ActiveDownloadsMenu({
  jobs,
  progress,
  onCancel
}: ActiveDownloadsMenuProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDocClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", onDocClick)
    return () => document.removeEventListener("mousedown", onDocClick)
  }, [open])

  if (jobs.length === 0) return null

  return (
    <div ref={rootRef} className="relative shrink-0">
      <CircularProgressRing progress={progress} size="sm" active>
        <button
          type="button"
          aria-expanded={open}
          aria-label="Active downloads"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-9 w-9 flex-col items-center justify-center gap-0 rounded-full bg-white/10 text-white hover:bg-white/15"
        >
          <IconSlot icon={IconDownload} size={14} className="text-white" />
        </button>
      </CircularProgressRing>
      {open && (
        <div className="absolute right-0 top-full z-20 mt-1.5 w-64 rounded-xl border border-white/10 bg-stone-900 p-1.5 shadow-xl">
          <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
            Downloading
          </p>
          <ul className="max-h-56 overflow-y-auto">
            {jobs.map((job) => {
              const pct = jobPercent(job)
              return (
                <li
                  key={job.collectionId}
                  className="group flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-white/5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-white">{job.collectionName}</p>
                    <p className="text-[10px] text-neutral-500">
                      {phaseLabel(job.phase)} · {pct}%
                    </p>
                    <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-black/40">
                      <div
                        className="h-full rounded-full bg-white/70 transition-[width]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Cancel download for ${job.collectionName}`}
                    onClick={() => onCancel(job.collectionId)}
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-neutral-500 opacity-0 transition-opacity hover:bg-red-500/15 hover:text-red-400 group-hover:opacity-100"
                  >
                    <IconSlot icon={IconMultiply} size={16} />
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
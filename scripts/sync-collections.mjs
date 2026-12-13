import { writeFileSync, mkdirSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const CHUNK_URL =
  "https://iconbuddy.com/_next/static/chunks/0b3t3_x9zc7qj.js"
const PATTERN = /key:"([a-z0-9-]+)",name:"([^"]+)",total:(\d+)/g

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const outPath = join(root, "src/data/collections.json")

const res = await fetch(CHUNK_URL)
if (!res.ok) {
  console.error(`Failed to fetch ${CHUNK_URL}: ${res.status}`)
  process.exit(1)
}

const js = await res.text()
const collections = []
let match
while ((match = PATTERN.exec(js)) !== null) {
  collections.push({
    key: match[1],
    name: match[2],
    total: Number(match[3])
  })
}

if (collections.length === 0) {
  console.error("No collections parsed from chunk")
  process.exit(1)
}

mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, JSON.stringify(collections, null, 2) + "\n")
console.log(`Wrote ${collections.length} collections to ${outPath}`)
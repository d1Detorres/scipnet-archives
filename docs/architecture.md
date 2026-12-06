# Architecture and operations

## Static application

Astro renders the dashboard, dossiers, directories, and tool pages as HTML. Native browser controls handle reading, dialog focus, and document navigation. Small client modules are bundled per route for interactive features. The shell loads no dataset until a visitor requests an interaction. Pagefind indexes the rendered dossier bodies and directory entries into downloadable search fragments. Catalog browsing fetches metadata once and renders 20 items per page. The relationship graph is a separate static payload fetched only on its route. The vault-themed artwork is a compressed local WebP, and the site renders without external scripts or font requests.

The source content model records original publication date (as available from Wikidot), the latest upstream revision date, raw HTML digest, authors, ACS classes when supplied, tags, source and license, and outgoing citations. Source links connecting two imported articles become local dossier links. Some legacy first-publication dates are Wikidot migration dates.

Client-side state lives behind the workspace storage module with a versioned JSON format. Future account synchronization can implement a remote adapter and explicit conflict handling at this boundary. There are no live account credentials.

## Synchronization

The public [SCP Data API](https://scp-data.tedivm.com/) exposes an item index and numbered content shards. The importer discovers shard locations and source page identities from that index and imports only reviewed selections. Requests are sequential, conditional where the provider supplies cache headers, and separated by at least 1.5 seconds. The app does not crawl Wikidot.

Each shard is cached independently. Set `SCP_IMPORT_CACHE` to persist shards in an alternate directory, or pass `--offline` to reuse a cached set without network requests. Set `SCP_IMPORT_OUTPUT` to preview the validated snapshot at another path. The pipeline verifies source domain, page identity, authors, and license, sanitizes HTML, converts common interaction patterns, validates all generated records, then atomically replaces the target file. Scanner and mutation helpers are under `scripts/`. An error leaves the last published snapshot intact and writes `last-error.log` in the cache directory. A retry can reuse previously cached shards.

The scheduled workflow runs daily at 04:23 UTC and supports manual dispatch. It validates changes and verifies the site build before committing a refreshed snapshot to the default branch. When the snapshot changes, it explicitly dispatches the deployment workflow. Every deployment runs the browser suite before publishing. A concurrent change to the default branch causes the refresh push to fail safely rather than overwrite another commit.

## Scope and expansion

The model and URL layout allow new numerical series without a hardcoded registry. The launch archive uses an explicit curated collection and one individually licensed in-article exhibit. Index growth can be incremental. For a much larger corpus, split the metadata catalog by series and avoid rendering all graph options before a root search. Expand fidelity for additional Wikidot components by implementing safe native equivalents with fixtures. Custom interactive features and unreviewed artwork remain available through original-source links.

By design, mirrored dossier pages carry `noindex,follow` to reduce competition with original source works in search engines. Pagefind still indexes them for on-site discovery.

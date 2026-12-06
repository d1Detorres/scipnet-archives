# SCiPNET Archives

SCiPNET Archives is an unofficial, static reference site for SCP Foundation fiction. Search the archive, open a dossier, or explore documented entities through the directory, map, relationship explorer, and terminal. Dossiers cite their authors and original SCP Wiki pages.

- [Live GitHub Pages site](https://d1detorres.github.io/scipnet-archives/)
- [Repository](https://github.com/d1Detorres/scipnet-archives)
- [SCP Wiki licensing guide](https://scp-wiki.wikidot.com/licensing-guide)

## Run locally

Requires Node.js 24 and npm.

```sh
npm ci
npm run dev
```

The Astro development server serves the interface and content. To exercise the generated search index, build and preview the production output.

```sh
npm run build
npm run preview
```

Use Ctrl+K or Cmd+K for global search. Dossiers support bookmarks, reading modes, text resizing, and progress. My Workspace stores preferences, history, collections, and saved searches in the current browser. Use its JSON export/import controls to move a workspace between browsers. The terminal starts with `HELP`. Its clearance setting affects roleplay only.

## Validate and test

```sh
npm run validate
npm run check
npm run lint
npm test
npm run build
npm run links
npx playwright install chromium
```

Playwright serves a built website. For the default GitHub Pages subdirectory, build with `SITE_BASE=/scipnet-archives`, then run `npm run test:e2e`. To test a root build, set `SITE_BASE=/` when running Playwright. Set `TEST_SITE_URL` to test a live deployment, and `CAPTURE_DIR` to save screenshots. `npm run test:performance` records Lighthouse results with the same base-path and remote URL options.

## Content and coverage

This is a reviewed launch collection across SCP Series I–IX. The wiki is continually expanded by its community. The site reports the current imported count on its dashboard and every published record links to its source. Directory cards are source-linked summaries. The facility map plots approximate locations where the source identifies a place and lists fictional, redacted, and unidentified locations separately. The relationship explorer cites its evidence.

```sh
npm run sync
npm run validate
```

Synchronization consumes the [SCP Data API](https://scp-data.tedivm.com/) bulk snapshot. Content and attribution are reviewed in `content/selection.json`. A daily workflow refreshes those records; newly discovered items require curatorial selection. See [architecture](docs/architecture.md), [content licensing](CONTENT-LICENSE.md), and [contributing](CONTRIBUTING.md).

## Deploy

Set **Settings → Pages → Build and deployment → Source → GitHub Actions**. The included workflow validates, lints, checks types, builds, checks links, and runs browser tests before deployment. A push to `main` deploys automatically. You can also run **Build and deploy** in the Actions tab. The workflow reads the origin and base path from the Pages configuration.

To self-host a static build, set `SITE_ORIGIN` to the public origin and `SITE_BASE` to the mount point before building. For a Pages custom domain, configure the domain and DNS in Pages settings. The workflow uses the resulting origin and path on the next run.

## License

MIT for original application code. SCP fiction and derivative content use CC BY-SA 3.0. Assets and fonts have individual records in [the asset manifest](content/assets.json).

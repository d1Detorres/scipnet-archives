# Contributing

Open an issue for a content correction, accessibility problem, or feature idea. Include the URL, expected behavior, and enough context to reproduce a problem.

For a new dossier, find its snapshot key in the SCP Data API index and verify its author credit, displayed designation, article license, and content against the SCP Wiki. Update `content/selection.json` with the designation, credited authors, and optional aliases. Run `npm run sync` and review the snapshot diff and local rendering. Special formats may need additional safe transformation rules or an explicit link back to the original experience.

For a directory entry, add the primary source to `content/entities.json`. Supply evidence for each relationship. Use approximate city or regional markers for documented places. Leave coordinates out when the story withholds the location or uses a fictional setting.

For a new image, include its creator, source, license and changes in `content/assets.json`. Keep a source link and image-specific attribution visible on the page. Supply meaningful alternative text. For SCP-173, use the text-only dossier unless a separate asset with a verified compatible license is explicitly reviewed.

Run validation, type checks, lint, unit and browser tests, and the built-site link checker before making a pull request. Update the relevant docs for meaningful changes.

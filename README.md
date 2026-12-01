# Jiewen Hu — Landscape Architecture

Personal portfolio of [Jiewen Hu](https://jiewenhu2026.github.io/). The project index covers the work that credits Jiewen in the publicly listed Projects collection of [Field Notes Studio](https://yuehui-gong.github.io/). *Leaving Traces* uses the creator’s standalone project page for artwork and narrative. Project pages preserve team credits and link back to the studio originals.

- Edit project narratives, team credits, slides, and award announcements in `content/projects.json`.
- Edit institutional publications and press in `content/press.json`. Link directly to the original publisher's material that names Jiewen.
- Edit official personal honors in `content/honors.json`. The Awards section on `/about/#awards` groups awards by year and links to the awarding body or its official announcement.
- Put project media in `docs/media/<project-slug>/` and use paths relative to that folder in each project record.

The homepage is shared in English. Interior pages have English and Simplified Chinese versions, with Chinese routes under `/zh/`. Both versions share the media and CV.
Update `content/projects.zh.json` by project slug and `content/press.zh.json` and `content/honors.zh.json` by the exact source URL. Keep project translations in the same order as their English narrative, slide, credit and award arrays. New archive entries without a translation fall back to the English record.

Run `node scripts/build.mjs` to regenerate website pages and the sitemap. The site is static, with no dependencies. GitHub Pages publishes `main:/docs`. Commit the updated input files, media, and generated pages together.

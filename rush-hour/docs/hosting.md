# Put it online

The build is a folder of plain files. It needs no server, no database and no key.

```sh
npm ci
npm run build      # makes dist/
```

Every address is relative, so the folder works at the root of a site or inside a path.

| Where | How |
| --- | --- |
| A static site host | Upload `dist` |
| A bucket behind a content network | Copy `dist`, and set long caching for `assets/` and none for `index.html` |
| A container | Serve `dist` with any small web server |
| GitHub Pages | See below |
| An email or a shared drive | `npm run offline`, then send `rush-hour.html` |

## GitHub Pages

In this repository two apps share one site, which GitHub serves from the `gh-pages` branch:

| Address | App | Comes from |
| --- | --- | --- |
| `/` | Forma | the root of the branch |
| `/rush-hour/` | Rush Hour | the `rush-hour` folder of the branch |

To update Rush Hour there, run `npm run build` and replace the contents of that folder with the contents of `dist`. Leave the rest of the branch alone.

### In a repository of its own

The workflow in `.github/workflows/rush-hour.yml` checks every change to this folder. It can also publish, but it replaces the whole site, so use that only where Rush Hour is the one app on it.

1. Open **Settings → Pages** and set the source to **GitHub Actions**.
2. Open **Actions → Rush Hour → Run workflow**, and tick *Publish to GitHub Pages*.

Pages works in a public repository, or in a private one on a paid plan. A published page is open to anyone who has the address, even when the repository is private, unless your organisation limits it.

## A strict content policy

This policy is enough for the built folder:

```
default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'self'
```

## For a team

Work stays in each person's browser. To share a design, send the link from *Copy link* or the design file from *Take it away*. To keep designs under review, store the files in a repository and run `npm run simulate -- --design file.json` on each change.

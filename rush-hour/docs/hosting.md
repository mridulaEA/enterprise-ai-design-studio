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
| <https://studio.enterpriseaitech.com/> | Forma | the root of the branch |
| <https://studio.enterpriseaitech.com/rush-hour/> | Rush Hour | the `rush-hour` folder of the branch |

To update Rush Hour there, run `npm run build` and replace the contents of that folder with the contents of `dist`. Leave the rest of the branch alone, above all `CNAME`, which holds the site's own address, and `.nojekyll`. Then open a pull request to `gh-pages`.

After a release, open both addresses in a browser and look at what each page asks for. The files here ask no other address for anything. A network in front of the site can add a script of its own, such as a visit counter. Switch it off there, or tell your visitors about it.

### Automated GitHub Pages workflow

`.github/workflows/rush-hour.yml` validates and tests every change to `rush-hour/`. To publish via GitHub Actions instead of a branch:

1. Open **Settings → Pages** and set the source to **GitHub Actions**.
2. Open **Actions → Studio CI → Run workflow**, and tick *Publish combined Forma + Rush Hour site via GitHub Pages Actions* — this builds Forma into `/` and Rush Hour into `/rush-hour/` together so neither studio overwrites the other.

Pages works in a public repository, or in a private one on a paid plan. A published page is open to anyone who has the address, even when the repository is private, unless your organisation limits it.

## A strict content policy

This policy is enough for the built folder:

```
default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'self'
```

It also keeps the page from reaching any other address. To let people read a public repository by its address, add `connect-src https://api.github.com https://raw.githubusercontent.com`. Without it they can still choose a folder or a zip.

## Inside a company portal

The studio works inside another page's frame. If that frame is sandboxed, allow scripts, downloads and the same origin, or saving will not work:

```html
<iframe src="/rush-hour/" sandbox="allow-scripts allow-same-origin allow-downloads" title="Rush Hour"></iframe>
```

The policy above already limits which pages may frame it. Add your portal to `frame-ancestors`.

## For a team

Work stays in each person's browser. They can move it to another computer from *Your work*. To share a design, send the link from *Copy link* or the design file from *Take it away*. To keep designs under review, store the files in a repository and run `npm run simulate -- --design file.json` on each change.

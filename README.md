# Sugar Links mini golf

Candy mini golf in the browser, in two versions. The start screen lets you pick:

- **Standard** (`standard/`): nine holes in glossy 3D, drawn with three.js.
- **Classic** (`classic/`): nine holes in the style of mid-2000s Shockwave web games.

Plain HTML and JavaScript with no build step. Serve the folder with any static host and open `index.html`.
Add `#standard` or `#classic` to the address to go straight to a version.

In each folder, `holes.js` or `hole.js` has the layout and ball physics, and `game.js` has controls, sound and scoring. `classic/art.js` and `classic/art-front.js` paint the classic graphics.

## Deployment

Every push to `main` deploys to https://hayatnoor.github.io/mini-golf/ through `.github/workflows/deploy.yml`.
This needs **Settings > Pages > Source** set to **GitHub Actions**.

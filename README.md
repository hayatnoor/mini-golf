# Sugar Links mini golf

Candy mini golf in the browser, in two versions. The start screen lets you pick:

- **Standard** (`standard/`): nine holes in glossy 3D, drawn with three.js.
- **Classic** (`classic/`): 18 holes in the style of mid-2000s Shockwave web games.

Plain HTML and JavaScript with no build step. Serve the folder with any static host and open `index.html`.
Add `#standard` or `#classic` to the address to go straight to a version.

In each folder, `holes.js` or `hole.js` has the layout and ball physics, and `game.js` has controls, sound and scoring. `classic/art.js` and `classic/art-front.js`, `classic/art-back.js` paint the classic graphics.

## Online play

Choose **Play a friend online > Start a round** in either version and send the link. Whoever opens it is player 2.
[PeerJS](https://peerjs.com)'s free public server introduces the two browsers, and the game then travels directly between them, so each side can see the other's IP address. Some strict networks block direct connections.
Progress is saved in each browser, so a reload or dropout picks up where it left off. The code is in `net.js`, and PeerJS 1.5.5 (MIT) is included as `peerjs-1.5.5.min.js`.

## Deployment

Every push to `main` deploys to https://hayatnoor.github.io/mini-golf/ through `.github/workflows/deploy.yml`.
This needs **Settings > Pages > Source** set to **GitHub Actions**.

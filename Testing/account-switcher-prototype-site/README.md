# Lifeway.com Account Switcher Prototype

A clickable prototype of the header account switcher, separate carts per account, moving items between carts, and guest checkout with the cart review sheet. Built for usability testing (for example, Maze website tests).

## Host on GitHub Pages

1. Create a repository (or use an existing one) and upload `index.html` and `.nojekyll` to the root.
2. In the repository, go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, pick your branch (for example `main`) and the `/ (root)` folder, then save.
4. After a minute, the site is live at `https://<org-or-user>.github.io/<repo>/`.

## Running a test session

- The prototype opens logged out, as a guest.
- Use the faint **Test controls** button in the bottom-left corner to start Tasks 1–5, reset to the logged-out start, or toggle the task banner and the second church.
- The banner turns green with "Task complete" when the items are in the right cart.
- **Sign out** in the account dropdown resets the prototype to the logged-out start.

## Notes

- Everything is in one file (`index.html`). The only external request is Google Fonts (Figtree and Libre Baskerville); the page still works without it.
- Nothing is saved between visits. Reloading the page starts over.
- Product covers are styled placeholders, not real images.

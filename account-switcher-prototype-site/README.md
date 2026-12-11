# Lifeway.com Account Switcher Prototype

A clickable prototype of the header account switcher, separate carts per account, moving items between carts, and guest checkout with the cart review sheet. Built for unmoderated testing (for example, Maze website tests).

## Files

| File | Who it's for | What it does |
| --- | --- | --- |
| `index.html` | Participants | The prototype. No test controls. Loads a task's starting state from its start URL. |
| `complete.html` | Testing tool | Goal page. The prototype goes here automatically when the participant moves the items to the right cart. |
| `ux-admin.html` | Research team | Every task's instructions, starting state, success criteria, start URL and goal URL (with copy buttons), URL options, and a session log for this browser. Not linked from the prototype. |

## Host on GitHub Pages

1. Upload all files (including `.nojekyll`) to the root of a repository.
2. In the repository, go to **Settings → Pages**, choose **Deploy from a branch**, pick your branch and the `/ (root)` folder, then save.
3. After a minute or so, the site is live at `https://<org-or-user>.github.io/<repo>/`.
4. Open `https://<org-or-user>.github.io/<repo>/ux-admin.html` to get the start and goal URLs for your testing tool.

## URLs

- Start: `index.html?task=t1` … `index.html?task=t5`
- Goal: `complete.html?task=t1` … `complete.html?task=t5`
- Free explore: `index.html` (logged out) or `index.html?task=free` (signed in)
- Options you can add to any start URL: `&banner=1` shows the task text inside the prototype; `&churches=2` links the user to two churches instead of one (the default); `&option=1` uses the previous-cart section instead of the move-items sheet (Option 2 is the default); `&step1optin=1` makes the selected cart’s items opt-in when a signed-in user changes the account at checkout (by default they're added automatically, like guest checkout).

## Notes

- `ux-admin.html` is hidden from search engines and not linked, but anyone with the URL can open it. Don't put anything sensitive there.
- The session log only shows sessions run in the same browser (for example, moderated sessions on the researcher's machine). Remote participants' results come from the testing tool.
- Nothing about the prototype state is saved between visits; each start URL begins fresh.
- The only external request is Google Fonts.

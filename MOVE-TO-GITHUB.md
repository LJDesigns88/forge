# Moving Forge to GitHub Pages

GitHub Pages is free forever for a public repo and has no usage cap you can hit
the way you hit Netlify's. The repo here is already committed and ready to push.

**Do step 0 first.** Everything else can wait; that one can't.

---

## Step 0 — get your data off Netlify (do this now)

`levi-forge.netlify.app` is still responding, so your data is still reachable.
Once it stops, it is gone.

1. Open **levi-forge.netlify.app** (or the Home Screen icon).
2. **Me → Your data → Copy my data.**
3. Paste it into a note on your phone. Title it "Forge backup".

That's about 4 KB and it holds every session, baseline, check-in, your bar and
plate setup, and your corrections. **It does not hold photos.**

If you want the photos too, do **Me → Your data → Export file** from **Safari**
(not the Home Screen icon — iOS blocks downloads inside installed web apps) and
save it to Files.

---

## Step 1 — make the repo

1. Go to **github.com/new**
2. Name: `forge`
3. **Public** — Pages needs public on the free plan. Only the app's code goes
   up; your training data never leaves your phone.
4. Do **not** tick "Add a README".
5. Create.

---

## Step 2 — push it

The remote is already set to `https://github.com/LJDesigns88/forge.git`, so
there is one command to run:

```bash
git -C /Users/levikaufman/Workout push -u origin main
```

The push asks for a username and password:

- **Username:** `LJDesigns88`
- **Password:** *not* your GitHub password — GitHub stopped accepting those.
  Make a token at **github.com/settings/tokens** → *Generate new token
  (classic)* → tick **repo** → generate → copy it → paste it as the password.

I already turned on the macOS keychain helper, so **you only do this once**.
After that it is remembered and I can push every future update myself without
asking you for anything.

---

## Step 3 — turn on Pages

1. In the repo: **Settings → Pages**
2. **Source:** Deploy from a branch
3. **Branch:** `main`, folder `/ (root)` → Save
4. Wait about a minute.

Your app is then at:

```
https://ljdesigns88.github.io/forge/
```

The trailing slash matters.

---

## Step 4 — move in

1. Open that URL in **Safari**.
2. Set a PIN (backups never contain your PIN, so this is always a fresh one).
3. **Me → Your data → Paste data in** → paste your backup → **Bring it in**.
4. Check **Me → Baseline numbers** and **Today** look right.
5. **Share → Add to Home Screen.**
6. Delete the old Netlify icon — but only once step 4 is confirmed, because
   deleting a Home Screen app erases its storage.

---

## After that

Updates are one command for me and nothing for you:

```bash
git -C /Users/levikaufman/Workout push
```

Then you open the app and pull down to refresh. Same URL forever, so your
history stays put.

I verified the whole thing works from a `/forge/` subpath — every screen, no
errors, and the service worker registers and activates at the right scope, so
offline and auto-update both work exactly as they do now.

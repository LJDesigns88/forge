# Forge — how to run it

Three things: how to use it so it actually works, how to update it when I send a
new version, and how to never lose your history.

---

## 1. Never lose your progress

**Your data lives on your phone only.** It is never uploaded, I cannot see it,
and no server has a copy. That is the privacy design — and it means the backup
is yours to make.

### The one habit worth having

Once a week, open **Me → Your data → Copy my data**. That puts everything
except photos on your clipboard, about 4 KB. Paste it into a note on your phone
titled "Forge backup" with the date. Takes fifteen seconds.

That single paste contains:

- every logged session and every set
- all your baseline numbers
- your bar weights, plates, dumbbells
- every daily check-in: sleep, protein, calories, nutrients
- your "too heavy / too easy" corrections
- your photo-map alignment

It does **not** contain your PIN (deliberately — a backup with your PIN in it is
a worse backup) and it does **not** contain photos.

### For photos as well

**Me → Your data → Export file** writes one `.json` with your photos included.
Do this one from **Safari**, not from the Home Screen icon — iOS blocks file
downloads inside installed web apps. Save it to Files or AirDrop it to your Mac.

### Restoring

**Paste data in** (for the clipboard copy) or **Restore file** (for the full
export). Both *add* to what is already there — neither wipes anything — so
there is no way to make things worse by trying.

### The one thing that genuinely deletes everything

**Deleting the Forge icon from your Home Screen erases its storage.** iOS treats
an installed web app's data as part of the app. Copy your data out *before* you
ever delete the icon or switch to a different link.

---

## 2. Updating when I send a new version

The site is `levi-forge.netlify.app`. The URL never changes, so your data stays
put across every update.

### The normal way

1. Unzip the file I send you.
2. Go to **app.netlify.com** → **levi-forge** → **Deploys**.
3. Drag the unzipped **folder** onto the drag-and-drop area.
4. Wait for "Published", then open the app and pull down to refresh.

That publishes to the same site, so nothing you have is touched.

### Why I can't just push it myself

Netlify started refusing production deploys from the command line ("Forbidden")
on 17 November. Draft deploys work, reads work, settings changes work — only
publishing to production is blocked. It is not build minutes, not a usage limit,
and not a locked deploy; I checked all three. Worth a look in Netlify for any
banner on the account. Until it clears, the drag-and-drop above is the way.

### After every update

The app checks for a new version each time you open it and swaps itself in
automatically. If something looks stale, close it fully from the app switcher
and reopen.

---

## 3. Getting the most out of it

### Do these and it works

**Log school PT when you get home.** This is the one that matters most. The
home session is chosen from what PT actually did plus what the week is short of.
No log means it is guessing.

**Check in before you train.** Sleep and how you feel decide how much of the
session you run. If you have not checked in, readiness shows `—` and the session
runs exactly as programmed — it will not invent a score.

**Enter your baselines once** (Me → Baseline numbers). Every weight is worked
back from them. Until they are in, the app is estimating from your bodyweight.

**Use "Too heavy / Too easy."** Each tap shifts that lift 7% and it stays
shifted, capped at ±30%. That is how the weights become yours instead of a
formula's.

### The week

| | School | Home |
|---|---|---|
| Mon | PT lower | Chest & Back — 15 sets |
| Tue | PT upper | **Rest** |
| Wed | — | Delts & Arms — 22 sets |
| Thu | PT lower + agility | **Rest** |
| Fri | PT upper | Side Delts, Arms & Core — 16 sets |
| Sat | — | Chest, Back & Arms — 17 sets |
| Sun | — | Glutes, Core & Shoulder Health — 17 sets |

The two rest days are part of the program, not gaps in it. You were doing ~190
sets a week between PT and home; the evidence-supported ceiling is 110–150 for
an adult with no school and no sport. Home is now 87.

**Swap** on the session card overrides any of it for that day. Your call wins.

### Food

Describe it in words — "pb and honey sandwich, 2 chobani, 6 oz salmon and rice".
It handles brands, fish, portions and units, and builds sandwiches from parts.

It tracks fiber, sugar, sat fat, sodium, potassium, calcium, iron, vitamin C and
vitamin D, and scores how processed the day was. Open **Nutrients** on the Food
card to see all of it against your targets.

### Photos

Same spot, same light, phone at the same tilt — the app ghosts your last shot
over the viewfinder so you can line it up. Upper days ask for 6 shots, leg days
8, the 360 wants tight shorts.

Then **Body → Me** puts the muscle map on your own photo with this week's work
pulsing red. Line the outline up once (drag, pinch, narrower/wider) and it
sticks.

### The honest part

Five hours of sleep scores 45 and turns the day red. That is not the app being
dramatic — at 15 you need 8–10, and sleep is the single biggest lever on
everything you are training for. If you want one change that does more than any
program I can write, it is that one.

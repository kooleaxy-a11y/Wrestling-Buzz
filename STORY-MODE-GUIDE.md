# Wrestling Buzz: Story Mode guide

## 1. What was added
- **Story Mode** page with a book icon in the top menu, the phone bottom bar ("Story") and a tile on the home page. Existing nav, pages and sign-in are unchanged.
- **Home**: Featured Series, Continue Reading, Available Series, Coming Soon (unreleased series, upcoming seasons and scheduled episodes) and a Characters strip.
- **Series page**: seasons, episode cards with page counts and "New / Page 4 of 7 / Read" status, season-complete message.
- **Comic reader**: full-screen reader, vertical scroll (default on phones) or page-by-page (swipe, tap the sides, arrow keys), page counter and progress bar, previous/next episode, back to season, full screen where the browser allows it. Pictures load as you scroll and keep their proportions (never stretched).
- **Characters**: profile pages (portrait, nickname, biography, Face/Heel/Tweener, style, championships, rivalries). The five starting characters are included; edit them in the manager.
- **Story manager** (admins only): series, seasons, episodes, characters, multi-page upload, reordering, preview, publish, schedule, unpublish, delete.
- **Rewards** using your existing XP and badges (see section 7).
- The first series **The Road to Glory** (WWA) is set up with Seasons 1 to 5 and the eight Season 1 episode titles as **drafts with no pages**, so readers see nothing until you publish.

## 2. Database changes (file: `story-mode.sql`)
Tables: `story_series`, `story_seasons`, `story_episodes`, `story_pages`, `story_characters`, `story_progress`, `story_rewards`, `story_stats`.
Storage: a public picture bucket named `story` (only admins can upload or delete).
Functions: `story_is_admin`, `story_save_progress`, `story_sync_progress`, `story_claim_rewards`, `story_reorder_pages` and a few helpers.
Rules: readers can only see published or scheduled episodes, and the pages only once an episode is live. Only logins on your `public.admins` list can create, edit, upload or publish. A database rule refuses to publish or schedule an episode that has no pages.

**Run it once:** Supabase > SQL Editor > New query > paste the whole file > Run. It is safe to run again.

## 3. Opening the admin dashboard
Log in to the site's **Admin** area as usual and tap **Open Story manager**. (Or open Story Mode while signed in with your admin email and tap **Manage**.) Sign in with the same admin email and password you use for "Live site stats". If it says the login isn't on the admin list, run in Supabase: `insert into public.admins (email) values ('your admin email');`

## 4. Add a new series
Manager > **+ New series**: title, description, company, planned seasons, cover artwork, status. Use **Published** when it should be visible (it shows under Coming Soon until its first episode goes live). Tick **Feature this series** to show it on the Story Mode home. Then open it and use **+ New season**, then **+ New episode**.

## 5. Upload and arrange pages
Open the episode > **Comic pages** > choose all the pictures at once (or drag them in on a computer). Pictures are sorted by file name (page1, page2, ... page10) and numbered automatically, shrunk and converted on your phone to save data, and saved as a draft. Use the arrows to move a page, the bin to delete it (numbering fixes itself), and **Preview** to read it exactly as readers will.


## Page Maker (no artwork skills needed for the lettering)
In an episode, under **Comic pages**, tap **Make a page with speech bubbles**.
1. Pick a layout: full page, 2, 3 or 4 panels.
2. Add a picture to each panel (made with any AI image tool, or any photo). Drag on the page to move a picture inside its panel; use Zoom to zoom.
3. Tap **+ Speech, + Thought, + Shout, + Caption or + Sound FX**, type your words, and drag the bubble where you want it. For speech and thought bubbles, drag the red dot so the tail points at the speaker. Change box width and text size with the sliders.
4. Tap **Add to episode**. The finished page joins the episode's page list (you can still reorder, delete, preview and publish it like any other page).
Tips: ask the AI image tool for pictures with no text in them, and keep the same written description of each character in every prompt so they look the same. The finished page is a flat picture, so to change the words later, delete that page and make it again.

## 6. Publish and schedule
- **Publish now**: you must tick "I have checked the pages" first.
- **Schedule release**: pick a date and time (buttons for next Tuesday and next Friday at 6 pm). The episode goes live by itself at that time; until then readers only see "Releases Fri, Dec 11, 6:00 PM".
- **Unpublish** returns it to draft. Episodes with no pages can't be published or scheduled, and deleting the last page pulls a live episode back to draft.

## 7. Reading progress and rewards
Progress is saved on the device every time the page changes (including the exact spot on the page) and sent to the account when signed in. Switching devices restores the same page. Progress read while logged out stays on the device and is merged into the account after sign-in. Open Story Mode and you'll see "Continue reading Episode 3 - Page 4".
Rewards (each only once per account, enforced in the database): +25 XP per episode, +100 XP for finishing a season, and badges First Issue, Page Turner (5 episodes, +50 XP), Season Finisher, Story Streak (3 days, +30 XP) and Never Miss an Episode (7 days, +75 XP). Logged-out readers earn nothing until they log in; finished episodes are then rewarded once.

## 8. Setup / configuration
No new environment variables. Steps: run `story-mode.sql`; upload `story.js` and the new `index.html` (and `fw-nav.js` if it isn't already there); redeploy. If your `sw.js` lists files to cache, add `story.js` there.

## 9. Testing done
Tested in a phone-sized headless browser against a simulated Supabase: nothing shows as available before publishing; admin upload of out-of-order files, automatic numbering, reordering, publish confirmation, scheduling, blocking of empty episodes; the reader (scroll and page-by-page modes, no stretching, resume on page 2 after a refresh); logged-out vs signed-in rewards, sync after sign-in and no duplicate XP; characters; ordinary users see no admin controls; no page errors.
**Not tested:** the SQL itself against a real Postgres, and uploads/permissions against your real Supabase. Do the check in section 10 first. The site has no build step (plain files), so there is no production build to run.

## 10. Remaining tasks
1. Run `story-mode.sql`, then in the manager upload a cover for the series and try one real episode as a draft + Preview before publishing.
2. Add portraits for the five characters. I wrote short biographies, Face/Heel/Tweener alignments and styles for them from your descriptions; edit anything you want.
3. Not built yet (the structure is ready for them): comments and reactions, championship histories, premium content.

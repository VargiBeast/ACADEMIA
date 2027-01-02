# ACADEMIA • Football Dynasty

## 3D Dynasty

Open [Dynasty](world/demo.html) to start in Trondheim. Auto Build uses the founding grant for a complete stadium and six supporting facilities. Later upgrades spend club funds. Play the seven chapters across the first eleven weeks, then keep managing the club. The activity on the pitch is ambient. Matchday simulates separate seven-a-side results.

The Cheats menu accepts typed codes and taps. The game keeps one local backup before the first cheat. Restore it from the bottom of that menu. Dynasty uses localStorage key `academia.park.v1` and has its own save. The [manual workshop](world/studio.html) is an independent layout sandbox. Three.js is bundled under assets/world/vendor/three and Lucide icon credits are in world/icons-license.txt.

Serve the repository root over HTTP for local development. Run `node tests/dynasty.mjs` to check the campaign, campus economy and cheats.

## Classic career

[Classic](index.html?classic) is an original, fictional seven-a-side youth management game. Open index.html through a static HTTP server or publish main from the root with GitHub Pages. No package installation is required. Saves are specific to the browser and site.

Play 12 fixtures per season and earn 24 points to win the cup. The seven strongest players play. Focus training, choose tactics, scout prospects, earn coaching qualifications, and buy five campus stages. The first stage is free. Graduates leave at 18 and can return as coaches after five full seasons. Rename the academy or enter a cheat under Settings.

The campus is an illustrated view with automatic placement and two assisted layouts. Full custom construction, real-world data, detailed contracts, 3D matches and senior leagues are future work. Coaching titles and costs are game mechanics.

Manrope is included under the SIL Open Font License. See manrope-license.txt.

## Season variety

Each season draws 12 distinct opponents from 24 fictional clubs, including a persistent derby rival. The calendar shows playing styles and ratings. Countering a style gives a five-point match rating advantage. Win the derby for €250. Each season has a separate €750 objective and a 24-point cup target.

Four manager decisions appear across the season. A card cannot return for the next two full draws. Some choices change a player permanently, others affect one or more matches, and sponsorship promises resolve over two games. Sim to next decision plays routine fixtures using the selected tactic and pauses for decisions or the season finale. History keeps a record of choices and outcomes.

Run `node test.mjs` to exercise 100 seasons. Future platforms such as Roblox would need their own renderer, persistence and gameplay implementation.

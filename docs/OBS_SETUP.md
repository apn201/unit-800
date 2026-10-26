# OBS broadcast setup

UNIT 800 has two pages: the private operator console and a stream-safe overlay. The overlay contains no controls or credentials.

## Add it to OBS

1. Keep `npm run server` and `npm run dev` running.
2. In OBS, select the scene that contains your game/camera capture.
3. Add **Sources → + → Browser** and name it `UNIT 800 HUD`.
4. Set the URL to `http://localhost:5173/?view=hud&transparent=1`.
5. Set width to `1920` and height to `1080`, then click **OK**. Put this source above the game/camera source in the Sources list.
6. Open `http://localhost:5173` separately in your normal browser as the operator console. Do not add this page to OBS.

The `transparent=1` flag removes UNIT 800’s black scene background; only the restrained red HUD is rendered over your content. OBS Browser Source already treats its browser canvas as transparent by default. The authenticated operator page now publishes a read-only state stream to the overlay, so OBS and the operator always show the same active round. Leave **Shutdown source when not visible** off for a smoother first live round.

## Quick rehearsal

1. In the operator console, choose **Clear consensus** and then **Close voting**.
2. Confirm the large directive appears over your game/camera in OBS.
3. Select **Executed**, check the result screen, and wait for the next command window.
4. Test one real command from Twitch chat before going live.

If OBS shows the prior version after an update, right-click the Browser Source → **Refresh**, or restart OBS. Use the transparent URL above; the regular `?view=hud` URL is intended for standalone demos and has an opaque diagnostic backdrop.

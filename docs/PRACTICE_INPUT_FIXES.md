# Practical controls update · 17 December 2026

- The simulated idle hand uses the connected hand mesh even with the webcam off. Mouse/keyboard and phone grips render independently of camera recognition. The idle avatar never generates hand commands.
- Sensor freshness is evaluated using current time, not an earlier UI clock tick. A newly received orientation sample no longer intermittently disarms the controller. Releasing the pour button stops flow without invalidating the held pose.
- Local HTTP motion is sampled every 50 ms, with one request in flight and no queue of old poses. Sensor integration stays at native frequency; phone UI samples at 20 Hz and the laboratory publishes React readouts at 20 Hz while Three.js interpolates pose each frame.
- Both touch and inertial tracking apply the explicitly selected position offset. The inertial option adds estimated physical displacement to that offset. Camera tracking still requires the visible marker and loses control when the marker is lost.
- Phone setup distinguishes touch positioning with real orientation, optical position tracking, and drifting inertial position estimates. The hold-to-pour button stays within reach, with current blockage/ownership feedback. Neither shaking nor tilt alone authorizes flow.
- Continuous pointing confirmation takes 1.2 seconds. The cabinet shows the target name, remaining time, row highlight and progress. Leaving/changing a target resets confirmation. A stalled/background frame cannot complete it. General hand-operated buttons also show confirmation feedback.
- Changing laboratory subject/experiment closes camera tools and releases the tracker. Switching biology sections stops recognition. Hidden pages and page exit also stop camera tracks and pending initialization.
- Chemistry has selectable Move / Lift / Tilt mouse modes. Physics has explicit orbit/zoom buttons and a visible practice sequence. Expanding keyboard help overlays the stage instead of shrinking it.
- Reaction observation uses a plain status and the observed phenomenon; the artificial completion percentage has been removed.
- All 84 local library clips and the two original copper clips have real extracted JPEG posters (86, about 942 KiB combined). Cards load lazy thumbnails rather than opening video streams. `scripts/generate-video-posters.py` regenerates them from local sources; each source retains its existing attribution/license, and the poster manifest records extraction time.

## Validation

- `npm test`, `npm run test:practice-ux`, `npm run typecheck`, `npm run lint`, and production build.
- `npm run test:phone:http`: independent synthetic HTTP/SSE endpoints, 23 ordered samples, tilt without permission, sustained transfer, conservation, release, stale orientation, signal loss, and feedback.
- Interactive browser: webcam off with an idle hand and apparatus grip; keyboard cabinet opening; mouse scrolling and End reaching the last chemical; phone controller at 390 × 844, explicit position preset and 45° touch tilt; held button transferred 16% in about two seconds, release stopped further transfer; desktop ownership disabled phone pouring and the phone recovered ownership explicitly.
- Both existing teacher/student demo credentials returned the expected roles from the login API. No account password was changed.
- Final browser build: thumbnail images loaded at 480 × 270; the first local clip decoded with `readyState=4`, duration 21.108 seconds and no media error. Direct mouse lift moved the bottle 24 cm; Page Up then E changed the readout to 27 cm / −7°. Opening keyboard help left the stage height unchanged. Leaving the experiment during camera startup removed its panel. Physics orbit/zoom, run/pause and recording produced a visible first measurement in the notebook, with no browser console errors in that test.

Physical Android/iPhone orientation, actual webcam gesture accuracy and mobile hardware frame rate have not been validated by these software/browser tests. HTTP LAN supports touch controls; actual device motion requires a secure phone URL. Video coverage remains 31/182 supported pairs; posters do not add missing reaction footage.

Temporary phone HTTPS probes in this session did not produce a usable relay: the SSH relay exceeded the 650 ms control budget and the Cloudflare relay did not become publicly reachable. Both helpers stopped without publishing pairing metadata. The local server remains available; a phone on the same Wi-Fi can use the touch controller. A stable HTTPS deployment is still needed to validate physical orientation on both mobile platforms.

## Local server

After `npm run build`, use `npm run start:local` on Windows. It starts Next.js in a hidden background process, records its PID in ignored `scratch/local-server-process.json`, and writes stdout/stderr there. It checks the lab HTTP response before returning. The process remains running after the invoking terminal command ends.

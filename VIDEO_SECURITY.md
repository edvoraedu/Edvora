# Secure lesson videos (YouTube)

Teachers add lesson videos in **Teacher portal › Learning Content › Lesson Videos**.
Students watch them in **Student portal › Online Learning › Recorded Lessons**.
Teachers see student activity in **Learning Content › Video Monitoring**, admins in
**Super Admin › Reports & Analytics › Video Monitoring**.

## Teacher checklist for each video
1. Upload to YouTube as **Unlisted** (not Private: private videos cannot be embedded).
2. In YouTube Studio › Details › Show more, keep **Allow embedding** on.
3. Paste the link in Lesson Videos and pick the course and lesson.

## How playback is protected
- Lesson APIs never send the YouTube link or id to students.
- Pressing Play creates a playback session. The backend checks the student is
  logged in, active, and approved/active in that course, then signs a 5-minute
  playback token (JWT) bound to that student, lesson and session.
- The video id is only released by `POST /api/students/videos/:lessonId/source`
  with a valid token, and enrollment is re-checked every time. Token requests
  are rate limited per student.
- The player hides YouTube's controls and blocks clicks on the YouTube frame
  (no "Watch on YouTube", no right-click, no download, no picture-in-picture).
- A moving watermark plus a faint tiled watermark show the student's name, ID,
  "Edvora" and a session code.
- PrintScreen / DevTools shortcuts show a warning and are logged for teachers.
  The video pauses when the tab is hidden.

## Honest limits (YouTube has no DRM)
- No Widevine/FairPlay/PlayReady, no HDCP, no OS-level screen-capture blocking.
- The browser must load the video from youtube.com, so a technical user can
  still find the video id in DevTools and open it on YouTube.
- Browser JavaScript cannot detect or stop OS screen recorders.
For real DRM, move premium lessons to a DRM provider (e.g. VdoCipher or Bunny
Stream MediaCage) later; the session/token/tracking design stays the same.

## Tracking rules
- **Play clicks** (`userInitiatedAttempts`): each time the student presses Play.
  Double clicks with the same attempt id are not counted twice.
- **Technical retries**: automatic reconnects after an error (max 4, backoff
  1s, 2s, 4s, 8s). Token refreshes are never counted.
- **Successful**: an attempt that reached playing. **Failed**: an attempt that
  ended in an error the player could not recover from.
- Watch time is capped server-side by real elapsed time.

## Server settings
`JWT_SECRET` (or a separate `VIDEO_TOKEN_SECRET`) must be set to a long random
string. Video playback refuses to start if it is missing or still the example value.

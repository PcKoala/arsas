# Sample footage

Cameras that have no stream address play a local sample video from this folder,
labelled "Sample footage" in the app.

Put these files here:

- `sample-1.mp4` (required; used as the fallback for every camera)
- `sample-2.mp4` (optional)
- `sample-3.mp4` (optional)

Cameras rotate through the three files by camera number (CAM-03 → sample-1,
CAM-01 → sample-2, CAM-02 → sample-3, and so on). A missing optional file falls back to `sample-1.mp4`.

Use MP4 with H.264 video. Short clips (10–60 s, 720p or smaller) work best; they loop.
Only use footage you have the right to use, for example your own recordings or
openly licensed clips. Do not use third-party CCTV feeds.

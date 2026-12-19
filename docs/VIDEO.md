# VieHackathon reaction media

## Reaction references

The lab and guided observation step share one catalog matcher in `src/media/reaction-media.ts`. A video appears as lesson evidence only after the learner has committed a prediction and run the recorded model. The comparison prompt asks for a visible detail and the conditions that remain unknown.

The catalog has 84 local Commons clips, two separately curated English publisher references, and the 109-entry multilingual SimLab snapshot. The default English collection puts the curated publisher sources first; the wider snapshot requires a deliberate opt-in. Lab previews are compact thumbnails for the selected pair, with a separate paginated library at `/videos`. Playback opens in a closeable dialog. Several entries can refer to the same pair. Unknown pairs do not inherit a guessed match. The library labels an independently selected clip as a reference example.

The new index is a snapshot of [SimLab's external-reaction-videos.json](https://github.com/ourstorycomic/simlab/blob/main/src/data/external-reaction-videos.json), Git blob `c1a06ac158771d203564bcc65b8c201bd96999ad`, retrieved during this implementation. Publisher names, source pages, explicit pair mappings, and metadata verification status are preserved in [the local snapshot](../src/data/external-reaction-videos.json).

YouTube sources are mapped using publisher metadata. Complete playback has not been independently reviewed. All of these references conservatively ask the learner to compare conditions. Embedding is optional and uses `youtube-nocookie.com` after a click; an original YouTube link remains available when embedding is blocked or removed. YouTube videos are played by their provider and are not copied into the repository. Thumbnail requests use an allowlisted same-origin proxy so browsing previews does not load a third-party player.

Local clips retain their author, source page, and individual license. [ATTRIBUTION.json](../public/experiment-videos/ATTRIBUTION.json) contains the full credits. A failed clip keeps its attribution and does not block the learning flow. Missing video evidence is not treated as evidence of a chemical result.

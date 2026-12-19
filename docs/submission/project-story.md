## Inspiration

A chemistry equation can be familiar while the visible reaction is still hard to explain. A student may see a copper coating on iron and conclude that iron has turned into copper. We wanted a learning activity that makes this initial idea visible, gives the student evidence to inspect, and lets them explain what changed.

VieHackathon is designed for secondary-school students who need a place to practise chemistry reasoning in a browser, including students with limited access to laboratory equipment.

## What it does

VieHackathon connects four steps: **predict, observe, explain, and apply**.

Students choose a prediction and record their confidence before running an experiment. They inspect a qualitative reaction model, a particle view, the recorded equation, and filmed references with source credits. After writing an explanation, they can request AI feedback and answer a related question in a new context.

The notebook keeps the original prediction beside the later explanation and transfer answer. A confident mistake remains available for reflection. Entries can be revisited, exported, or printed.

The project also includes:

- Six guided lessons in English and Vietnamese, covering precipitation, gas evolution, and metal reactivity.
- An open laboratory with a searchable chemical shelf, experiment presets, automatic explanations of phenomena, and a follow-up lab analyst.
- A reaction-video library with thumbnails, English-first sources, and notices about differences in experimental conditions.
- A personal daily exam with varied numerical amounts, shuffled choices, and a study streak. The day's questions stay fixed after reload.
- Pouring animations, optional sound, keyboard controls, and reduced-motion support.

## How we built it

Next.js, React, and TypeScript provide the interface and server routes. The application's recorded chemistry supplies equations and observations. Groq, using GPT-OSS 20B, provides feedback on a student's reasoning and suggests a follow-up question. The displayed equation and authored answer scoring remain controlled by the application data.

Browser storage preserves learning records on the device. We implemented an optional Neon PostgreSQL notebook integration for Vercel, with server-side validation, parameterized queries, and anonymous guest sessions. The recorded demo uses device storage; live cloud persistence depends on connecting and migrating the database.

The chemistry simulation code and reaction data already present in the repository supplied the foundation for this revision. We extended that foundation with the guided learning sequence, evidence notebook, inline explanations, daily-exam variation, and revised interface. External reaction footage and the SimLab source index retain their attribution.

OpenAI Codex assisted with implementation, testing, documentation, and demo preparation.

## Challenges we ran into

The main challenge was keeping the explanation tied to the experiment the student was actually viewing. Changing chemicals while an AI request was still running could otherwise display feedback for the previous pair. We added request cancellation and checks against the active reaction.

We also had to preserve the meaning of answers when options were shuffled, keep saved daily questions stable after reload, and make the route home accessible from the lab, dialogs, and small screens. Cloud failures needed to preserve the learner's device copy and show the correct storage status.

## Accomplishments

We completed a working learning flow from prediction to a saved notebook entry, with AI feedback and filmed evidence available along the way. The local verification run passed 75 logic, database, and media checks and 46 browser/API checks, covering lesson flows, storage, mobile layouts, keyboard use, and API behaviour. The database tests execute the real application SQL in embedded PostgreSQL; they do not claim a live Neon deployment.

## What we learned

The most useful feedback starts from a student's own explanation and a specific observation. Keeping the original prediction made the notebook more informative than a final score alone. Separating recorded chemistry from generated explanations also made the system easier to test and made its limits clearer to learners.

## What's next

We want to review the lessons with chemistry teachers and test them with students, with appropriate consent. That would help us improve the prompts and assess whether students can explain related reactions later. Classroom sharing, account recovery, and a clear retention policy are further steps toward school use.

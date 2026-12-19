# Submission notes

Ready-to-copy text: [project story](submission/project-story.md), [elevator pitch](submission/elevator-pitch.txt), and [Built with tags](submission/built-with.txt).

## Project

**VieHackathon | Chemistry workbook**

A browser workbook for secondary-school chemistry, with six bilingual lessons, a virtual laboratory, and saved notes.

## Problem

A student can memorize an equation without being able to explain the observed change. Access to practical chemistry also varies between schools.

VieHackathon gives students a short sequence to work through: record a prediction, inspect a reaction model, write an explanation, and answer a related question. The notebook keeps the original prediction and later answer together.

## What the demo shows

- A complete iron/copper sulfate lesson, including a prediction that does not match the result.
- A qualitative reaction model, a particle diagram, and the recorded equation.
- Optional tutor feedback based on the student's explanation and server-selected lesson.
- A follow-up question and a saved notebook entry.
- A zinc/copper comparison that holds the acid and conditions fixed.
- English and Vietnamese content, keyboard controls, export, and printing.

## Technical approach

Next.js, React, and TypeScript provide the interface and server routes. The existing chemistry engine supplies reaction equations and observations.

Tutor feedback uses Groq with GPT-OSS 20B. It returns structured text that the server validates. The model does not generate the equation shown in the lesson or calculate the authored question results.

The cloud notebook uses Neon PostgreSQL. Server-side validation and parameterized queries scope entries to an anonymous guest session. Browser storage keeps a local copy when the service is unavailable.

The target deployment is Vercel. Describe cloud persistence as live only after the database and deployed application have been connected and tested.

## Verification

The repository includes tests for reaction consistency, answer validation, saved progress, PostgreSQL operations, API behavior, full lesson flows, mobile layouts, keyboard use, and automated accessibility checks. See [the verification record](VERIFICATION.md).

These checks establish software behavior. They are not a classroom evaluation or evidence of improved learning outcomes.

## Next work

Test the lessons with students and chemistry teachers, with appropriate consent. Review written explanations and delayed follow-up answers to identify where students need more support. Account recovery, classroom sharing, and a retention policy would be needed for school use.

## Tools and assistance

Next.js, React, TypeScript, Groq, GPT-OSS 20B, Neon PostgreSQL, Vercel, Lucide, Playwright, axe-core, PGlite, and the Node test runner.

OpenAI Codex assisted with implementation, design changes, testing, and documentation. Include the actual development timeline and identify pre-existing work in the submission.

## Before submitting

- Enter the real team, Ryze Submission ID, demo URL, and video URL.
- Check that the demo works without a signed-in developer account.
- Keep the recording under three minutes.
- Use current screenshots and label sample learning sessions.
- State the actual database and AI configuration.
- Include media attribution and development assistance.
- Verify that no secret appears in screenshots, the video, or tracked files.
- Confirm the deadline in the submission account; the public masthead and detailed rules list different dates.

[Official overview](https://ryzehacks.devpost.com/) · [Rules](https://ryzehacks.devpost.com/rules)

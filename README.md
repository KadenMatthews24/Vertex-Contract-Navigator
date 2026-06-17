# Vertex Contract Navigator

Prototype web app for Procurement contract Q&A.

## Open The App

Open `index.html` in a browser, or run a simple local web server from this folder.

## What This Version Does

- Shows a searchable vendor/contract workspace.
- Uses the preloaded sample PDFs from `../Sample Contract PDFs`.
- Searches extracted PDF text.
- Produces answer cards with answer, source evidence, possible concerns, recommended next step, and shareable summary.

## Current Limitations

- This version uses a local prototype answer engine rather than a live AI model.
- It does not connect to Asana yet.
- It does not include login or role-based permissions yet.

## Future Production Direction

The production version should connect to Asana CLM, sync vendor tasks and attachments, enforce Vertex access rules, and use a secure server-side AI workflow.

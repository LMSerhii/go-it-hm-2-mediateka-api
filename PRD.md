# Mediateka API: product requirements

This document describes current behavior.

## Product

Mediateka keeps a personal list of books, movies, series and games: what the user plans, what is in progress, and what is completed and how they rated it.

It is a learning project. Its users are people who track their own media, and developers who build clients on the API. It runs only locally and has no frontend.

## Features

- Account: register, log in, log out, get the current user.
- Media items: create, read, update, delete.
- List: pages, newest first or sorted by rating, with filters by type and by status.
- API documentation for other developers: an OpenAPI 3 description in `docs/openapi.yaml` and a Swagger UI page at `/docs`. Both open without login. When an endpoint changes, the description is updated in the same change as the code.

### Out of scope

- Shared lists and roles.
- New media types or statuses, and progress by episode.
- Password change, account deletion, and logout from all devices.

## Business rules

### Items

- An item has a title (1-100 characters after trimming), a type (`book`, `movie`, `series`, `game`) and a status (`planned`, `in_progress`, `completed`). A new item is `planned` unless the request says otherwise.
- Any status can change to any other status.

### Rating and completion date

- A rating is a whole number from 1 to 5. This scale is final.
- Only a completed item can have a rating. The rating is optional.
- When an item becomes completed, it gets the current date as its completion date. Later edits keep that date while the item stays completed.
- When an item stops being completed, its rating and completion date are erased for good. This is intended.

### List

- A page has 20 items by default and 100 at most.
- The list can be sorted by rating in both directions, highest first by default. Unrated items are always last. Items with the same rating, and unrated items, are newest first in both directions. The parameters are `sort=rating` and `order=asc` or `order=desc`. `order` without `sort` is rejected with 400 under `errors.order`. Without `sort` and `order`, the list stays newest first.
- The list can be filtered by one type, by status, or by both: then an item must match both. The list is filtered first, then sorted, then divided into pages. The totals count only the filtered items. A type that is not valid, or several types, is rejected with 400 under `errors.type`.
- An unknown query parameter is ignored.

### Access and accounts

- Every list is private. Another user's item looks like a missing one (404).
- One account per email. Letter case in the email does not matter.
- A password has at least 8 characters.
- Registration also logs the user in.
- A session lasts 7 days from login, and activity does not extend it. Logout ends only the current session.

## Open questions

None.

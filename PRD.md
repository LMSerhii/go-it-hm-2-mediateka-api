# Mediateka API: product requirements

"Planned" marks what is decided but not built yet. Everything else describes current behavior.

## Product

Mediateka keeps a personal list of books, movies, series and games: what the user plans, what is in progress, and what is completed and how they rated it.

It is a learning project. Its users are people who track their own media, and developers who build clients on the API. There is no frontend yet. A frontend is planned, then a deployment.

## Features

- Account: register, log in, log out, get the current user.
- Media items: create, read, update, delete.
- List: pages, newest first or sorted by rating, with filters by type and by status.
- API documentation for other developers: an OpenAPI 3 description in `docs/openapi.yaml` and a Swagger UI page at `/docs`. Both open without login. When an endpoint changes, the description is updated in the same change as the code.

### Planned later

- Search by title.
- Filter by rating.
- Statistics.

### Out of scope

- Shared lists and roles.
- New media types or statuses, and progress by episode.
- Password change, account deletion, and logout from all devices.

## Business rules

### Items

- An item has a title (1-100 characters after trimming), a type (`book`, `movie`, `series`, `game`) and a status (`planned`, `in_progress`, `completed`). A new item is `planned` unless the request says otherwise.
- Any status can change to any other status.
- Planned: a user cannot have two items with the same title and type. Titles are compared without letter case and without spaces at the ends. A duplicate is rejected with 409. To read or watch something again, the user changes the status of the existing item. The same title with another type is a different item.

### Rating and completion date

- A rating is a whole number from 1 to 5. This scale is final.
- Only a completed item can have a rating. The rating is optional.
- When an item becomes completed, it gets the current date as its completion date. Later edits keep that date while the item stays completed.
- When an item stops being completed, its rating and completion date are erased for good. This is intended.
- Planned: the user can remove the rating and keep the item completed.
- Planned: the user can set the completion date, for example for a book finished last year. The request sends a date without time (`YYYY-MM-DD`). A future date is rejected. A date for an item that is not completed is rejected with 400 under `errors.completedAt`, the same way as a rating.

### List

- A page has 20 items by default and 100 at most.
- The list can be sorted by rating in both directions, highest first by default. Unrated items are always last. Items with the same rating, and unrated items, are newest first in both directions. The parameters are `sort=rating` and `order=asc` or `order=desc`. `order` without `sort` is rejected with 400 under `errors.order`. Without `sort` and `order`, the list stays newest first.
- The list can be filtered by one type, by status, or by both: then an item must match both. The list is filtered first, then sorted, then divided into pages. The totals count only the filtered items. A type that is not valid, or several types, is rejected with 400 under `errors.type`.
- Planned: an unknown query parameter is rejected with 400. Today it is ignored.

### Access and accounts

- Every list is private. Another user's item looks like a missing one (404).
- One account per email. Letter case in the email does not matter.
- A password has at least 8 characters.
- Registration also logs the user in.
- A session lasts 7 days from login, and activity does not extend it. Logout ends only the current session.

## Open questions

- Order: when do the other planned rules come (rating removal, completion date, duplicate check, 400 for an unknown query parameter)?
- Completion date: does the response keep the current date with time, or change to `YYYY-MM-DD`? In which time zone is a date "in the future"?
- Statistics: which numbers? To settle when the feature starts.
- Frontend and deployment: will the frontend run on another origin (this affects CORS and the session cookie)? Where will the API run? To settle when the frontend work starts.

# Filter the list by type

## Goal

A user can see only their books, movies, series or games.

## Behavior

Done when:

### Request

- `GET /media` accepts a new optional query parameter: `type`.
- `type` has one value: `book`, `movie`, `series` or `game`. The response contains only the items of this type.
- Without `type`, the list contains items of all types.
- Only these exact values are valid. Anything else returns 400 with `errors.type`.

### With the other parameters

- `type` works together with `status`, `sort`, `order`, `page` and `perPage`. With `type` and `status`, an item must match both.
- The list is filtered first, then sorted, then divided into pages.
- `totalItems` and `totalPages` count only the filtered items.
- Without `sort`, the filtered list is newest first.
- The response format does not change.

### Documentation

- `docs/openapi.yaml` describes the parameter and the new 400 response.

## Edge cases

- **No matching items**: not an error. Returns 200 with an empty `items`, `totalItems: 0` and `totalPages: 0`.
- **Not valid**: several types (`type=movie&type=series`), an empty value (`type=`), another letter case (`type=Book`) and an unknown type (`type=podcast`).

## Out of scope

- Selecting several types, or excluding a type.
- The number of items of each type.
- Filter by rating and search by title.
- Sorting by type.
- New media types.
- A 400 for an unknown query parameter. A misspelled name, such as `types=book`, is still ignored.
- Changes to the `status` filter.

## Open questions

None.

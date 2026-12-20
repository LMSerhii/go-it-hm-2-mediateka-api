# Sort the list by rating

## Goal

A user can see their best or worst rated items first.

## Behavior

Done when:

### Request

- `GET /media` accepts two new query parameters: `sort` and `order`.
- `sort` has one value: `rating`.
- `order` is `asc` (lowest rating first) or `desc` (highest rating first). With `sort=rating` and no `order`, the order is `desc`.
- Without `sort` and `order`, the list stays newest first.
- Any other value of `sort` or `order` returns 400 with `errors.sort` or `errors.order`.
- `order` without `sort` returns 400 with `errors.order`: `Order is allowed only with sort`.

### Order of the items

- Unrated items are always last, in both directions.
- Items with the same rating are newest first by the date they were added, in both directions. The same applies to unrated items.
- The response format does not change.

### With the filter and pages

- Sorting works together with `status`, `page` and `perPage`.
- The whole filtered list is sorted first, then divided into pages.

### Documentation

- `docs/openapi.yaml` describes both parameters, the order of the items and the new 400 responses.
- `PRD.md` no longer marks the rule as "Planned".

## Edge cases

- **Ascending order**: for ratings 4 (added yesterday), 4 (added last year), 2 and two unrated items, the result is 2, 4 (yesterday), 4 (last year), then the unrated items, newest first.
- **No rated items**, such as `status=planned&sort=rating`: not an error. The items are newest first.
- **Invalid `order` without `sort`**, such as `order=up`: returns 400 with `errors.order`.

## Out of scope

- Sorting by other fields, such as title, date added or completion date.
- Filters by type and by rating.
- A 400 for an unknown query parameter. A misspelled name, such as `sortBy=rating`, is still ignored.
- Rating removal and changes to the completion rule.

## Open questions

None.

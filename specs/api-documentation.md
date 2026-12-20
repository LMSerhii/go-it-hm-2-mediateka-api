# API documentation

## Goal

Developers who build clients on the API can learn it, try it and import its description without access to the repository.

## Behavior

Done when:

### Access

- `/docs` shows a Swagger UI page. It redirects to `/docs/`.
- `/docs/index.html`, the sample page of Swagger UI with the description of another API, returns 404.
- `/docs/openapi.yaml` returns the description, the same one that is in the repository at `docs/openapi.yaml`.
- Both addresses open without login, in every environment, including after deployment.

### Content

- The description is in OpenAPI 3.1 format and in English.
- It covers every endpoint of the API, including `/docs` and `/docs/openapi.yaml`.
- It describes current behavior only. A rule marked "Planned" in `PRD.md` enters the description in the same change as its code.
- Each endpoint lists every error it returns on purpose (400, 401, 404, 409), with the response format and an example that has the real message text.
- The introduction describes once the errors that belong to no single endpoint, such as 500 and the 404 for an unknown route. It says that an unknown route under `/media` returns 401 without a session.
- The description says that an unknown query parameter is ignored.
- The login example uses the demo user from `README.md` and says that this user exists only where the demo data was loaded.
- The description tells clients to rely on the status code and the keys in `errors`. The `message` text is for people and is not a contract.

### Trying requests

- "Try it out" works for every endpoint and sends real requests to the same API that serves the page.
- The page warns that "Try it out" changes real data.
- After a login or registration on the page, requests to `/media` work without any further setup.

### Keeping it current

- `npm test` fails when the API has an endpoint that the description does not have, and the reverse. The check includes `/docs` and `/docs/openapi.yaml`. It cannot see an endpoint that a middleware without a path answers, or one added with `router.use(path, handler)`.
- `npm test` fails when the description file is missing or is not valid OpenAPI 3.
- A change to an endpoint updates the description in the same change. The author checks fields, rules and message texts, because the test compares only the list of endpoints.
- `README.md` has a short link to `/docs` and keeps its `curl` examples.

## Edge cases

- **Visitor without a session**: the page and the file open as usual. A "Try it out" request to an endpoint that needs a session returns 401.
- **Real data**: "Try it out" requests create, change and delete the real data of the logged-in user.
- **Another user's item**: the description says that it returns the same 404 as a missing item.
- **Rating for an item that is not completed**: the description shows the 400 response with `errors.rating`.
- **Demo data not loaded**: the login example returns 401. The visitor registers instead.
- **Description file missing or invalid on a running API**: `/auth` and `/media` keep working. Only the documentation fails.

## Out of scope

- Changes to the behavior of `/auth` and `/media`. Report a bug found while writing the description separately.
- Access from other origins (CORS). It is settled with the frontend, see the open questions in `PRD.md`.
- API versions, such as `/v1`.
- A custom page design: the page keeps the standard Swagger UI look.
- Translation of the description.
- Client code generation and a ready-made Postman collection.

## Open questions

None.

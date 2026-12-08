# Endterm · Online Library

A Vue library catalog with title and author search, categories, book details, favorites and reading statuses.

```sh
npm ci
npm run dev
```

| Role | Email | Password |
| --- | --- | --- |
| Reader | reader@example.com | library123 |
| Admin | admin@example.com | library123 |

New accounts have the reader role. Readers can set a status or favorite a book on its details page, then see the result in My shelf. Admins can also add a book to the catalog.

## Demo

1. Search the catalog for “Austen” or select a category. Open a book to show the dynamic route.
2. Open `/shelf` while signed out to show the route guard. Register or sign in, then favorite a book and set its status to Reading.
3. Open My shelf and switch between Favorites and Reading list. Refresh the browser to verify that the session and shelf are restored.
4. Sign in as admin and add a book. Try opening `/admin` as a reader to show the role restriction.

## Implementation

- Vue Router has lazy-loaded pages, a dynamic book route and guards for authentication and roles.
- Axios sends GET and POST requests to a local JSON API. `useRequest` provides loading and error states. Pinia manages auth, catalog and shelf state. The auth token is stored in Pinia and localStorage.
- `BookGrid`, `BookCard` and `RequestState` reuse named or default slots. `useBookFilters` uses computed values and watchers to keep filters shareable via the URL. Data loads on mount or when the book route changes.
- Ant Design forms validate credentials and book details. The API validates writes and enforces the admin role.
- The API runs with both `npm run dev` and `npm run preview` and stores demo data in an ignored local JSON file. It is intended for the class demo.
- Run `npm run build` for a production bundle, then `npm run preview` to run that bundle with the local API.

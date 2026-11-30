# bonus task

a small chat app with vue 3, pinia, vue router, composables and ant design vue.

run `npm install`, then `npm run dev`. open the vite link in the terminal.

demo login: `student@example.com` / `123456`.

the local mock server on port 3001 creates a token after login. the client saves it in localStorage. chats and messages live in the server's memory, so they reset when the server restarts. replies appear a moment after you send a message.

mockapi.io needs a project URL and account, so this version uses a local mock service instead.

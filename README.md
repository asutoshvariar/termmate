# TermMate

A terminal emulator with AI chat integration, featuring Xterm.js and SSH connectivity.

Warning: project is janky.

## To access the application:

Set GEMINI_API_KEY in your env file. Also set:
- SSH_HOST (IP address)
- SSH_PORT (Server port)
- SSH_USERNAME (Server user)
- SSH_PRIVATE_KEY_PATH (Private key linked to server login for that user)
- If you want to use a plaintext private key instead, you could use SSH_PRIVATE_KEY.
- SSH_SERVER_PORT should be set to 3002 ideally. (This is for the proxy connections)

in that env file as well to connect to a remote server.

To make it work (in my experience):
1. `npm run dev:all`
2. Open http://127.0.0.1:3001.
3. Enjoy! You'll need to give it mic access.
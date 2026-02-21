# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## SMS OTP backend (Twilio)

This project includes a simple Express server (`server.js`) used during development to send OTP SMS messages. It exposes two endpoints under `/api`:

- `POST /api/send-otp` — body `{ phone }` sends a 6-digit code via Twilio.
- `POST /api/verify-otp` — body `{ phone, code }` verifies the code.

### Getting started

1. **Install server dependencies**:
   ```bash
   npm install express cors twilio
   ```
2. **Set environment variables** (e.g. in your shell or a `.env` file):
   ```bash
   export TWILIO_ACCOUNT_SID=your_sid
   export TWILIO_AUTH_TOKEN=your_auth_token
   export TWILIO_FROM_NUMBER=+1234567890
   ```
3. **Launch the backend**:
   ```bash
   npm run server
   ```
   (listens on `http://localhost:4000`)
4. **Start the frontend** in another terminal:
   ```bash
   npm run dev
   ```

The Vite dev server proxies requests prefixed with `/api` to the Express process. In production you'd deploy the Express server separately and secure the Twilio credentials.

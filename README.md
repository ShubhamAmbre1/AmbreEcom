# AmbreEcom

## Run with Docker

Requirements: Docker Desktop with Docker Compose.

Before starting, create a `.env` file in this folder with:

```env
DB_USER=postgres
DB_PASSWORD=change-me
RAZORPAY_KEY_ID=your-key-id
RAZORPAY_KEY_SECRET=your-key-secret
MAIL_USERNAME=your-email
MAIL_PASSWORD=your-email-password
```

Generate the JWT key pair (requires OpenSSL) from the repository root in PowerShell:

```powershell
New-Item -ItemType Directory -Force keys
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out keys/private.pem
openssl pkey -in keys/private.pem -pubout -out keys/public.pem
```

From this folder, run:

```bash
docker compose up --build
```

Open the frontend at `http://localhost:4200`. The API gateway is available at `http://localhost:8080`. The Eureka server on `http://localhost:8761`

Stop the containers with `Ctrl+C`, or run `docker compose down`.

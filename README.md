# ShowLatch

ShowLatch is a movie ticket booking system for customers, theatre owners, and admins. Choose a city to see movies with bookable shows, pick a theatre and start time, then select seats. Clerk handles sign-in, MongoDB reserves seats, and Stripe test checkout produces a ticket after payment confirmation.

[Browse movies](https://client-seven-mu-47.vercel.app/) · [Book tickets by city](https://client-seven-mu-47.vercel.app/theater) · [Owner workspace](https://client-seven-mu-47.vercel.app/owner) · [Admin dashboard](https://client-seven-mu-47.vercel.app/admin) · [API readiness](https://showlatch.onrender.com/api/health/ready)

## Roles and access

| Role | Access | Responsibilities |
| --- | --- | --- |
| Customer | Browse as a guest. Sign in to book. | Select a city, movie, theatre, showtime, and seats. Complete checkout and open the ticket in **My Bookings**. |
| Theatre owner | Sign in at `/owner`, submit the theatre name, city, and street address, and wait for admin approval. | Add named screens, schedule movies, set base prices, and view bookings for the approved theatre. Owners can edit or delete shows until a booking record exists. |
| Admin | Sign in at `/admin` with a Clerk account whose private metadata contains `"role": "admin"`. | Approve or reject theatre applications, manage the movie catalog and homepage posters, view registered users and bookings, and compare shows, paid bookings, tickets, and revenue by theatre, screen, or movie. |

To grant admin access, choose the ShowLatch instance in Clerk, open **Users**, select the account, and add `"role": "admin"` to its **Private metadata**, preserving any existing fields.

## How a movie becomes bookable

1. The admin adds a movie under **Manage Movies**. The owner submits a theatre application. These steps can happen independently.
2. After approval, the owner adds a screen and schedules the movie with a date, India start time, and base ticket price. ShowLatch checks the movie duration to prevent overlapping shows on the screen.
3. **Book tickets** lists the film in that theatre’s city when a show falls within the next seven days. Selecting the movie shows available times grouped by theatre.
4. The customer chooses seats and proceeds to checkout. MongoDB holds the seats while payment is pending. A verified Stripe webhook confirms payment and the ticket appears in **My Bookings**. Expired unpaid holds release the seats for another customer.

## ⚙️ How It Works (Request Flow)

After a signed-in customer chooses a city, movie, theatre, and showtime, ShowLatch handles the booking as follows.

```mermaid
sequenceDiagram
    actor Customer
    participant UI as React frontend
    participant API as Express API
    participant DB as MongoDB
    participant Stripe as Stripe Checkout

    Customer->>UI: Select seats and proceed to checkout
    UI->>API: POST /api/booking/create with show ID and seats
    API->>DB: Create pending booking and hold seats in one transaction
    alt A selected seat is already taken
        DB-->>API: Seat conflict, transaction rolled back
        API-->>UI: 409 Conflict
        UI-->>Customer: Choose available seats
    else Seats held
        DB-->>API: Pending booking ID
        API->>Stripe: Create checkout session for this booking
        Stripe-->>API: Checkout URL
        API-->>UI: Return checkout URL
        UI-->>Customer: Redirect to Stripe Checkout
        Customer->>Stripe: Submit test payment
        Stripe->>API: Send signed payment webhook
        API->>API: Verify signature and paid status
        API->>DB: Mark booking paid and confirm seats
        Customer->>UI: Open My Bookings
        UI->>API: Request booking history
        API->>DB: Read bookings for signed-in customer
        DB-->>API: Confirmed booking
        API-->>UI: Return ticket details
        UI-->>Customer: Display ticket and seat numbers
    end
```

If the customer leaves checkout, the unpaid hold expires and the seats become available again. If the customer returns before the webhook arrives, the booking stays pending until the server confirms payment.

## Demo catalog and screenshots

The MongoDB demo includes 40 Telugu films, poster art, and YouTube previews. Sample shows rotate across Pennar Talkies in Proddatur, Deccan Picture House in Hyderabad, and Krishna Cinemas in Vijayawada. All three venues use demo inventory. The catalog works with TMDB disabled.

**1. Choose a city to browse its available movies.**

![Movie poster cards for shows in Hyderabad](docs/screenshots/city-movies.jpg)

**2. Open a movie and choose a theatre showtime.**

![Showtimes grouped by theatre with screen names and ticket prices](docs/screenshots/showtimes.jpg)

**3. Select seats for that show before checkout.**

![Interactive seat map with a selected seat](docs/screenshots/seat-map.jpg)

## Run locally

Use Node.js 22 and npm, a MongoDB Atlas cluster or another replica set, and a Clerk development instance. MongoDB transactions enforce seat reservations. Redis is optional for browsing and booking.

```bash
git clone https://github.com/venky-iiits/ShowLatch.git
cd ShowLatch
npm --prefix server ci
npm --prefix client ci
cp -n server/.env.example server/.env
cp -n client/.env.example client/.env.local
```

Set the following values in `server/.env`. Keep credentials in your ignored local environment files.

```dotenv
PORT=3000
CLIENT_URL=http://localhost:5173
MONGODB_URI=your_mongodb_connection_string
CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key
LOCAL_DEMO_MODE=true
TMDB_API_KEY=
REDIS_URL=
```

Set `MONGODB_IP_FAMILY=6` if your connection uses IPv6. For Stripe setup, see [Test checkout](#test-checkout).

Set these values in `client/.env.local`. Use the publishable key from the same Clerk instance as the server.

```dotenv
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
VITE_BASE_URL=http://localhost:3000
VITE_LOCAL_DEMO_MODE=true
```

Run the seed, then start the API:

```bash
npm --prefix server run seed:demo
npm --prefix server start
```

Start Vite in a second terminal:

```bash
npm --prefix client run dev
```

Open [ShowLatch](http://localhost:5173). Pick a film, date, hall, and showtime to open the seat map. The [API readiness endpoint](http://localhost:3000/api/health/ready) reports whether the server can reach its configured dependencies.

The seed reads `server/scripts/data/telugu-2026.json` and creates missing shows for the rolling demo schedule. Rerun it to replenish future dates. It targets the database in `MONGODB_URI`, so use a separate database for local experiments. Running it twice for the same dates preserves existing shows and bookings.

### Switch to TMDB mode

Set `LOCAL_DEMO_MODE=false` and `VITE_LOCAL_DEMO_MODE=false`, add a TMDB Read Access Token to `server/.env` as `TMDB_API_KEY`, and restart the API and Vite. Readiness requires TMDB in this mode.

## Test checkout

1. Set `STRIPE_SECRET_KEY` in `server/.env` to a Stripe test-mode secret key. Start the Stripe CLI listener in the same sandbox and leave it running.

   ```bash
   stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded --forward-to http://localhost:3000/api/webhooks/stripe
   ```

2. Copy the listener’s `whsec_…` signing secret into `STRIPE_WEBHOOK_SECRET` in `server/.env`. Restart the API with `npm --prefix server start` so it loads the secret.
3. Sign in with Clerk, choose a seat, and pay with test card `4242 4242 4242 4242`, a future expiry, and a three-digit CVC.
4. Stripe returns you to **My Bookings**. ShowLatch displays the ticket as paid after the webhook confirms the booking. Open the same showtime in a separate browser session to verify that the seat is unavailable.

## Project layout

| Path | Contents |
| --- | --- |
| `client/` | React, Vite, Tailwind CSS, and Clerk |
| `server/` | Express API, Mongoose models, booking flows, Stripe webhook, and Inngest jobs |
| `server/scripts/seed-demo.js` | MongoDB demo catalog seed |
| `docs/` | [Booking concurrency](docs/redis-booking.md), [payment troubleshooting](docs/payment-booking-debug.md), and [deployment](docs/production-deployment.md) |
| `.github/workflows/ci.yml` | GitHub Actions checks for lint, tests, and the client build |

## Checks

```bash
npm --prefix server run lint
npm --prefix server test
npm --prefix client run lint
npm --prefix client test
npm --prefix client run build
```

The optional MongoDB integration tests need a disposable replica-set database. Configuration is documented in [server/.env.example](server/.env.example).

## Credits and license

Poster sources and YouTube video IDs are recorded with the catalog. Some previews are trailers or first glimpses.



ShowLatch is maintained in [venky-iiits/ShowLatch](https://github.com/venky-iiits/ShowLatch)

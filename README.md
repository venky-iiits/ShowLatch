# ShowLatch

ShowLatch is a cinema ticket booking app with movie discovery, showtimes, and an interactive seat map. Clerk handles sign-in, MongoDB holds seats during checkout, and Stripe confirms payments through a verified webhook. Paid tickets appear in **My Bookings**.

The local demo includes **The Lantern Express**, **Orbit of the Tide**, and **Sunday in Copper**. It needs MongoDB and Clerk to run the booking demo. Add Stripe test credentials to complete a test payment.

## Features

- **Movie discovery** with Now Showing, upcoming releases, search, trailers, and favorites in TMDB mode.
- **Local demo catalog** with three fictional films, bookable showtimes, and local poster artwork.
- **Seat selection** with availability updates and seat prices shown before checkout.
- **Booking history** with ticket details and payment status.
- **Admin dashboard** for showtime management, bookings, and homepage settings.

## Run locally

Use Node.js 22 and npm, a MongoDB Atlas cluster or another replica set, and a Clerk development instance. MongoDB transactions enforce seat reservations. Redis is optional for browsing and booking.

```bash
git clone https://github.com/venky-iiits/ShowLatch.git
cd ShowLatch
npm --prefix server ci
npm --prefix client ci
cp server/.env.example server/.env
cp client/.env.example client/.env.local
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

The seed adds two showtimes per movie for each of the next three cinema dates. Rerun it when the schedule gets old. Existing shows, seat holds, and bookings are preserved.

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

## Interface preview

These screenshots come from the upstream project and show the seat map and booking history.

| Seat map | My Bookings |
| --- | --- |
| ![Cinema seat map](images/client/seatlayout.png) | ![Booking history](images/client/my_booking.png) |

## Credits and license

ShowLatch is maintained in [venky-iiits/ShowLatch](https://github.com/venky-iiits/ShowLatch). It is adapted from [NitroCine by Hoang Duc](https://github.com/HoangDuc1003/Cinema-booking), which provides the original booking engine and interface. The [MIT license](LICENSE) and original copyright notice are included.

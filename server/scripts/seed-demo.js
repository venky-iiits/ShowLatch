import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../configs/db.js';
import Movie from '../models/Movie.js';
import Show from '../models/Show.js';
import { readFile } from 'node:fs/promises';
import { HALLS, normalizeShowPrice } from '../services/nowPlayingShowSyncService.js';
import { isMongoDuplicateKey } from '../services/seatService.js';
import { getIndiaShowtimeDateKey, parseIndiaCinemaShowDateTime } from '../services/showtimeService.js';

const DEMO_MOVIES = JSON.parse(await readFile(new URL('./data/telugu-2026.json', import.meta.url), 'utf8'));

const PLACEHOLDER = '/demo-art/poster.png';
// Snapshot of BookMyShow's Hyderabad listings checked on 10 Dec 2026.
// Repeated future slots are local demo inventory; the external link is the
// source of truth for live cinema schedules and seat availability.
const MOVIE_SHOWTIMES = [
    { movieId: 'local-demo-vrushakarma', hall: HALLS[0], times: ['16:20', '19:35', '22:55'] },
    { movieId: 'local-demo-alias-rukmini', hall: HALLS[1], times: ['16:45', '19:40', '23:10'] },
];

const getIndiaScheduleDateKeys = (now, days) => {
    const today = getIndiaShowtimeDateKey(now);
    const date = new Date(`${today}T00:00:00.000Z`);
    return Array.from({ length: days }, (_, index) => {
        const current = new Date(date);
        current.setUTCDate(current.getUTCDate() + index);
        return current.toISOString().slice(0, 10);
    });
};

const insertIfMissing = async (model, identity, fields, now) => {
    try {
        const result = await model.updateOne(identity, {
            $setOnInsert: { ...fields, createdAt: now, updatedAt: now },
        }, { upsert: true, timestamps: false, runValidators: true });
        return result.upsertedCount;
    } catch (error) {
        // A concurrent run can win the unique key before this upsert commits.
        if (isMongoDuplicateKey(error) && await model.exists(identity)) return 0;
        throw error;
    }
};

async function main() {
    try {
        await connectDB({ ensureIndexes: false });
        await Show.init();

        const now = new Date();
        const dates = getIndiaScheduleDateKeys(now, 3);
        const showPrice = normalizeShowPrice();
        let moviesInserted = 0;
        let showtimesInserted = 0;

        for (const movie of DEMO_MOVIES) {
            moviesInserted += await insertIfMissing(Movie, { _id: movie._id }, {
                ...movie,
                poster_path: movie.poster_path || PLACEHOLDER,
                backdrop_path: movie.backdrop_path || movie.poster_path || PLACEHOLDER,
                casts: [],
                vote_average: 0,
            }, now);

            // Upgrade only the curated catalog metadata of previously seeded titles.
            const { catalog, poster_path, teaserId, mediaLabel, posterSource } = movie;
            await Movie.updateOne({ _id: movie._id }, { $set: {
                catalog, poster_path, backdrop_path: movie.backdrop_path || poster_path, teaserId, mediaLabel, posterSource,
            } }, { timestamps: false });
            const movieSchedule = MOVIE_SHOWTIMES.find(({ movieId }) => movieId === movie._id);
            if (!movieSchedule) continue;
            for (const date of dates) {
                for (const time of movieSchedule.times) {
                    const identity = {
                        movie: movie._id,
                        showDateTime: parseIndiaCinemaShowDateTime(date, time),
                        hall: movieSchedule.hall,
                    };
                    if (identity.showDateTime <= now) continue;
                    showtimesInserted += await insertIfMissing(Show, identity, {
                        showPrice,
                        source: 'local-demo',
                        region: 'IN',
                        bookingOpen: true,
                        scheduleStatus: 'scheduled',
                    }, now);
                }
            }
        }

        console.info('[demo-seed]', JSON.stringify({ moviesInserted, showtimesInserted, dates }));
    } catch (error) {
        console.error('[demo-seed] Failed:', error.code || error.name);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

await main();

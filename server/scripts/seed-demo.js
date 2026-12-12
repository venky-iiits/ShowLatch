import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../configs/db.js';
import Movie from '../models/Movie.js';
import Show from '../models/Show.js';
import { readFile } from 'node:fs/promises';
import { demoSchedules, prepareDemoVenues, prepareRotationScreens } from './demoVenues.js';
import { normalizeShowPrice } from '../services/nowPlayingShowSyncService.js';
import { isMongoDuplicateKey } from '../services/seatService.js';
import { getIndiaShowtimeDateKey, parseIndiaCinemaShowDateTime } from '../services/showtimeService.js';

const DEMO_MOVIES = JSON.parse(await readFile(new URL('./data/telugu-2026.json', import.meta.url), 'utf8'));

const PLACEHOLDER = '/demo-art/poster.png';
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
        const placements = await prepareDemoVenues();
        const dates = getIndiaScheduleDateKeys(now, 3);
        const showPrice = normalizeShowPrice();
        let moviesInserted = 0;
        let showtimesInserted = 0;

        for (const movie of DEMO_MOVIES) {
            if (await Movie.exists({ _id: movie._id, catalog: 'removed' })) continue;
            moviesInserted += await insertIfMissing(Movie, { _id: movie._id }, {
                ...movie,
                poster_path: movie.poster_path || PLACEHOLDER,
                backdrop_path: movie.backdrop_path || movie.poster_path || PLACEHOLDER,
                casts: [],
                vote_average: 0,
            }, now);

            // Upgrade only the curated catalog metadata of previously seeded titles.
            const { catalog, poster_path, teaserId, mediaLabel, posterSource } = movie;
            await Movie.updateOne({ _id: movie._id, adminEdited: { $ne: true } }, { $set: {
                catalog, poster_path, backdrop_path: movie.backdrop_path || poster_path, teaserId, mediaLabel, posterSource,
            } }, { timestamps: false });
            const movieSchedule = demoSchedules.find(({ movieId }) => movieId === movie._id);
            if (!movieSchedule) continue;
            for (const date of dates) {
                for (const time of movieSchedule.times) {
                    const placement = placements.get(movie._id + '/' + time);
                    const identity = {
                        movie: movie._id,
                        showDateTime: parseIndiaCinemaShowDateTime(date, time),
                        hall: placement.hall,
                    };
                    if (identity.showDateTime <= now) continue;
                    showtimesInserted += await insertIfMissing(Show, identity, {
                        ...placement,
                        showPrice,
                        source: 'local-demo',
                        region: 'IN',
                        bookingOpen: true,
                        scheduleStatus: 'scheduled',
                    }, now);
                }
            }
        }

        const screens = await prepareRotationScreens();
        const slots = ['09:00', '12:45', '16:30', '20:15'];
        const activeMovies = await Movie.find({ catalog: 'telugu-2026' }).select('_id runtime').lean();
        const active = new Map(activeMovies.map(movie => [movie._id, movie]));
        const writes = [];
        for (const date of getIndiaScheduleDateKeys(now, 7)) {
            const day = Math.floor(Date.parse(date) / 86400000);
            for (const [index, placement] of screens.entries()) {
                for (const [slot, time] of slots.entries()) {
                    const position = day * 8 + (index % 2) * 4 + slot;
                    const movie = active.get(DEMO_MOVIES[position % DEMO_MOVIES.length]._id);
                    const start = parseIndiaCinemaShowDateTime(date, time);
                    if (!movie || start <= now) continue;
                    // Unknown runtimes reserve the full slot without inventing film metadata.
                    const duration = movie.runtime || 225;
                    if (duration > 225) continue;
                    const identity = { screen: placement.screen, showDateTime: start };
                    writes.push({ updateOne: { filter: identity, upsert: true, timestamps: false,
                        update: { $setOnInsert: { ...placement, movie: movie._id, showDateTime: start,
                            endsAt: new Date(start.getTime() + duration * 60000), showPrice, region: 'IN',
                            source: 'local-demo', bookingOpen: true, scheduleStatus: 'scheduled', createdAt: now, updatedAt: now } } } });
                }
            }
        }
        if (writes.length) showtimesInserted += (await Show.bulkWrite(writes, { ordered: true })).upsertedCount;
        console.info('[demo-seed]', JSON.stringify({ moviesInserted, showtimesInserted, dates }));
    } catch (error) {
        console.error('[demo-seed] Failed:', error.code || error.name);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

await main();

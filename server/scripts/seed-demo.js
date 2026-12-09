import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../configs/db.js';
import Movie from '../models/Movie.js';
import Show from '../models/Show.js';
import { DEMO_MOVIES } from '../services/demoCatalog.js';
import { getScheduleDateKeys, HALLS, normalizeShowPrice } from '../services/nowPlayingShowSyncService.js';
import { isMongoDuplicateKey } from '../services/seatService.js';
import { parseCinemaShowDateTime } from '../services/showtimeService.js';

const PLACEHOLDER = '/demo-art/poster.png';
const SHOWTIMES = ['15:00', '19:00'];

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
        const dates = getScheduleDateKeys({ now, days: 3, startOffset: 1 }).map(({ dateKey }) => dateKey);
        const showPrice = normalizeShowPrice();
        let moviesInserted = 0;
        let showtimesInserted = 0;

        for (const [index, movie] of DEMO_MOVIES.entries()) {
            moviesInserted += await insertIfMissing(Movie, { _id: movie._id }, {
                ...movie,
                poster_path: PLACEHOLDER,
                backdrop_path: PLACEHOLDER,
                original_language: 'en',
                casts: [],
                vote_average: 0,
            }, now);

            for (const date of dates) {
                for (const time of SHOWTIMES) {
                    const identity = {
                        movie: movie._id,
                        showDateTime: parseCinemaShowDateTime(date, time),
                        hall: HALLS[index],
                    };
                    showtimesInserted += await insertIfMissing(Show, identity, { showPrice }, now);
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

import Movie from '../models/Movie.js';
import SiteConfig from '../models/SiteConfig.js';

const catalog = { catalog: 'telugu-2026' };
const identity = { key: 'telugu-demo-hero' };

export async function getDemoHero() {
    const [availableMovies, config] = await Promise.all([
        Movie.find(catalog).sort({ release_date: -1, title: 1 }).lean(),
        SiteConfig.findOne(identity).lean(),
    ]);
    const settings = config?.homeHero || { mode: 'auto', movieIds: [] };
    const byId = new Map(availableMovies.map(movie => [movie._id, movie]));
    const liveMovies = settings.mode === 'manual'
        ? settings.movieIds.map(id => byId.get(id)).filter(Boolean)
        : availableMovies.slice(0, 5);
    return { settings, availableMovies, liveMovies };
}

export async function saveDemoHero({ mode, movieIds }) {
    if (mode === 'auto') movieIds = [];
    if (!['auto', 'manual'].includes(mode) || !Array.isArray(movieIds) ||
        (mode === 'manual' && (movieIds.length !== 5 || !movieIds.every(id => typeof id === 'string') ||
        await Movie.countDocuments({ ...catalog, _id: { $in: movieIds } }) !== 5))) {
        throw Object.assign(new Error('Choose five distinct catalog movies for manual mode.'), { status: 400 });
    }
    await SiteConfig.updateOne(identity, { $set: { homeHero: { mode, movieIds } } }, { upsert: true });
    return getDemoHero();
}

export async function randomizeDemoHero() {
    const movies = await Movie.aggregate([{ $match: catalog }, { $sample: { size: 5 } }, { $project: { _id: 1 } }]);
    return saveDemoHero({ mode: 'manual', movieIds: movies.map(movie => movie._id) });
}

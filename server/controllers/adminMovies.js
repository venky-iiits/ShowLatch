import { randomUUID } from 'node:crypto';
import Show from '../models/Show.js';
import Movie from '../models/Movie.js';

const catalog = 'telugu-2026';
const placeholder = '/demo-art/poster.png';

export async function listCatalogMovies(_req, res) {
    const movies = await Movie.find({ catalog }).sort({ title: 1 }).lean();
    res.json({ movies });
}

export async function saveCatalogMovie(req, res) {
    const { title, overview, original_language, release_date, runtime, genre, poster_path = '' } = req.body || {};
    if (![title, overview, original_language, genre].every(value => typeof value === 'string' && value.trim()) ||
        !Number.isInteger(runtime) || runtime < 1 || typeof release_date !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(release_date) || !Number.isFinite(Date.parse(release_date)) ||
        new Date(release_date).toISOString().slice(0,10) !== release_date ||
        typeof poster_path !== 'string' || (poster_path && poster_path !== placeholder && !/^https:\/\/[^\s]+$/i.test(poster_path))) {
        return res.status(400).json({ message: 'Enter movie details, a valid release date, a positive duration and an HTTPS poster URL.' });
    }
    const genres = genre.split(',').map(name => name.trim()).filter(Boolean).map(name => ({ name }));
    if (!genres.length) return res.status(400).json({ message: 'Enter at least one genre.' });
    const fields = { title: title.trim(), overview: overview.trim(), original_language: original_language.trim(),
        release_date, runtime, genres, poster_path: poster_path || placeholder, adminEdited: true };
    if (req.params.id) {
        const movie = await Movie.findOneAndUpdate({ _id: req.params.id, catalog }, { $set: fields }, { returnDocument: 'after', runValidators: true });
        if (!movie) return res.status(404).json({ message: 'Movie no longer exists.' });
        return res.json({ movie });
    }
    const movie = await Movie.create({ ...fields, _id: 'local-demo-' + randomUUID(), catalog, casts: [], vote_average: 0, backdrop_path: fields.poster_path });
    return res.status(201).json({ movie });
}

export async function deleteCatalogMovie(req, res) {
    try {
        await Movie.db.transaction(async session => {
            const movie = await Movie.findOneAndUpdate({ _id: req.params.id, catalog },
                { $set: { catalog: 'removed', adminEdited: true } }, { session });
            if (!movie) throw Object.assign(new Error('Movie no longer exists in the catalog.'), { status: 404 });
            if (await Show.exists({ movie: movie._id, bookingOpen: true, showDateTime: { $gte: new Date() } }).session(session)) {
                throw Object.assign(new Error('Remove upcoming shows before deleting this movie.'), { status: 409 });
            }
        });
        return res.sendStatus(204);
    } catch (error) {
        if ([404,409].includes(error.status)) return res.status(error.status).json({ message: error.message });
        throw error;
    }
}

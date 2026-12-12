import Show from '../models/Show.js';
import Booking from '../models/Booking.js';
import Theatre from '../models/Theatre.js';
import Screen from '../models/Screen.js';
import Movie from '../models/Movie.js';

export async function theatreStats(_req, res) {
    const [theatres, screens, movies, groups] = await Promise.all([
        Theatre.find({}, 'name city').lean(), Screen.find({}, 'name theatre').lean(),
        Movie.find({ catalog: 'telugu-2026' }, 'title').lean(),
        Show.aggregate([
            { $lookup: { from: Booking.collection.name, localField: '_id', foreignField: 'show',
                pipeline: [{ $match: { isPaid: true } }, { $group: { _id: null, bookings: { $sum: 1 },
                    tickets: { $sum: { $size: '$bookedSeats' } }, revenue: { $sum: '$amount' } } }], as: 'sales' } },
            { $set: { sales: { $first: '$sales' } } },
            { $group: { _id: { theatre: '$theatre', screen: '$screen', movie: '$movie' }, shows: { $sum: 1 },
                bookings: { $sum: '$sales.bookings' }, tickets: { $sum: '$sales.tickets' }, revenue: { $sum: '$sales.revenue' } } },
        ]),
    ]);
    const venues = new Map(theatres.map(t => [String(t._id), t.name + ' · ' + t.city]));
    function rows(key, names, fallback) {
        const totals = new Map();
        function row(id) {
            if (!totals.has(id)) totals.set(id, { id, name: names.get(id) || fallback, shows: 0, bookings: 0, tickets: 0, revenue: 0 });
            return totals.get(id);
        }
        for (const id of names.keys()) row(id);
        for (const group of groups) {
            const total = row(String(group._id[key] || 'unassigned'));
            for (const metric of ['shows','bookings','tickets','revenue']) total[metric] += group[metric];
        }
        return [...totals.values()].sort((a,b) => b.revenue-a.revenue || a.name.localeCompare(b.name));
    }
    res.json({ theatres: rows('theatre',venues,'Unassigned theatre'),
        screens: rows('screen',new Map(screens.map(s => [String(s._id), [venues.get(String(s.theatre)),s.name].filter(Boolean).join(' · ')])), 'Unassigned screen'),
        movies: rows('movie',new Map(movies.map(m => [m._id,m.title])), 'Former catalog movie') });
}

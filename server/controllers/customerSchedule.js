import Show from '../models/Show.js';
import Theatre from '../models/Theatre.js';
import Screen from '../models/Screen.js';
import { getIndiaShowtimeDateKey } from '../services/showtimeService.js';

export async function customerSchedule(_req, res) {
    const now = new Date();
    const shows = await Show.find({ bookingOpen: true, scheduleStatus: { $ne: 'closed' },
        theatre: { $ne: null }, screen: { $ne: null }, hall: { $ne: 'Virtual Hall' },
        showDateTime: { $gt: now, $lt: new Date(now.getTime() + 7 * 86400000) } })
        .select('movie theatre screen showDateTime showPrice')
        .populate({ path: 'theatre', model: Theatre, match: { status: 'approved' }, select: 'name city address' })
        .populate({ path: 'screen', model: Screen, select: 'name theatre' })
        .populate({ path: 'movie', match: { catalog: 'telugu-2026' }, select: 'title poster_path runtime' })
        .sort({ showDateTime: 1 }).lean();
    const available = shows.filter(s => s.movie && s.theatre && String(s.screen?.theatre) === String(s.theatre._id));
    res.set('Cache-Control', 'no-store').json({ shows: available.map(show => ({
        ...show, date: getIndiaShowtimeDateKey(show.showDateTime),
    })) });
}

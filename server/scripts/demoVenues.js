import Theatre from '../models/Theatre.js';
import Screen from '../models/Screen.js';
import Show from '../models/Show.js';

const venues = [
    { name: 'Pennar Talkies', city: 'Proddatur' },
    { name: 'Deccan Picture House', city: 'Hyderabad' },
    { name: 'Krishna Cinemas', city: 'Vijayawada' },
];

export const demoSchedules = [
    { movieId: 'local-demo-vrushakarma', legacyHall: 'Hall 1', screen: 'Screen 1', times: ['16:20', '19:35', '22:55'] },
    { movieId: 'local-demo-alias-rukmini', legacyHall: 'Hall 2', screen: 'Screen 2', times: ['16:45', '19:40', '23:10'] },
];

export async function prepareDemoVenues() {
    const placements = new Map();
    for (const [index, venue] of venues.entries()) {
        const identity = { ...venue, owner: 'showlatch-demo', address: 'Demo venue' };
        const theatre = await Theatre.findOneAndUpdate(identity, { $setOnInsert: { status: 'approved' } },
            { upsert: true, returnDocument: 'after' });
        for (const schedule of demoSchedules) {
            const screen = await Screen.findOneAndUpdate({ theatre: theatre._id, name: schedule.screen },
                { $setOnInsert: { scheduleRevision: 0 } }, { upsert: true, returnDocument: 'after' });
            const time = schedule.times[index];
            const placement = { hall: [venue.name, venue.city, screen.name].join(' · '), theatre: theatre._id, screen: screen._id };
            placements.set(schedule.movieId + '/' + time, placement);
            await Show.updateMany({ movie: schedule.movieId, source: 'local-demo', theatre: null, hall: schedule.legacyHall,
                $expr: { $eq: [{ $dateToString: { date: '$showDateTime', timezone: 'Asia/Kolkata', format: '%H:%M' } }, time] }
            }, { $set: placement });
        }
    }
    return placements;
}

// Two additional demo screens run four slots each day. A five-day cycle
// gives every catalog title a slot in every city inside the booking window.
export async function prepareRotationScreens() {
    const result = [];
    for (const venue of venues) {
        const theatre = await Theatre.findOne({ ...venue, owner: 'showlatch-demo' });
        for (const name of ['Screen 3', 'Screen 4']) {
            const screen = await Screen.findOneAndUpdate({ theatre: theatre._id, name },
                { $setOnInsert: { scheduleRevision: 0 } }, { upsert: true, returnDocument: 'after' });
            result.push({ theatre: theatre._id, screen: screen._id, hall: [venue.name, venue.city, name].join(' · ') });
        }
    }
    return result;
}

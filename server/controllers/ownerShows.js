import { clerkClient } from '@clerk/express';
import mongoose from 'mongoose';
import Theatre from '../models/Theatre.js';
import Screen from '../models/Screen.js';
import Show from '../models/Show.js';
import Movie from '../models/Movie.js';
import Booking from '../models/Booking.js';
import { parseIndiaCinemaShowDateTime, getIndiaShowtimeDateKey } from '../services/showtimeService.js';

export async function approvedOwner(req, res, next) {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) return res.sendStatus(404);
    const theatre = await Theatre.findOne({ _id: req.params.id, owner: req.auth().userId, status: 'approved' }).lean();
    if (!theatre) return res.sendStatus(403);
    req.theatre = theatre;
    next();
}

export async function ownerSchedule(req, res) {
    const theatre = req.theatre._id;
    const [screens, shows, movies] = await Promise.all([
        Screen.find({ theatre }).sort({ name: 1 }).lean(),
        Show.find({ theatre }).populate('movie', 'title').sort({ showDateTime: -1 }).lean(),
        Movie.find({ catalog: 'telugu-2026' }, 'title runtime').sort({ title: 1 }).lean(),
    ]);
    const bookings = await Booking.find({ show: { $in: shows.map(s => s._id) } }, 'show bookedSeats amount status isPaid')
        .sort({ createdAt: -1 }).lean();
    res.json({ screens, shows, movies, bookings });
}

export async function addScreen(req, res) {
    const account = await clerkClient.users.getUser(req.auth().userId);
    if (account.privateMetadata?.role === 'admin') {
        return res.status(403).json({ message: 'Only theatre owner accounts can add screens.' });
    }
    const { name } = req.body || {};
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 80) {
        return res.status(400).json({ message: 'Enter a screen name of up to 80 characters.' });
    }
    try {
        const screen = await Screen.create({ theatre: req.theatre._id, name: name.trim() });
        res.status(201).json({ screen });
    } catch (e) {
        if (e.code === 11000) return res.status(409).json({ message: 'This screen name already exists.' });
        throw e;
    }
}

async function editableShow(req, session) {
    const id = req.params.showId;
    const show = mongoose.isObjectIdOrHexString(id)
        ? await Show.findOne({ _id: id, theatre: req.theatre._id }).session(session) : null;
    if (!show) throw Object.assign(new Error('Show not found in this theatre.'), { status: 404 });
    if (await Booking.exists({ show: id }).session(session) || Object.keys(show.occupiedSeats || {}).length) {
        throw Object.assign(new Error('This show has booking records. Its schedule is locked to preserve ticket history.'), { status: 409 });
    }
    return show;
}

export async function deleteShow(req, res) {
    try {
        await Show.db.transaction(async session => {
            const show = await editableShow(req, session);
            await show.deleteOne({ session });
        });
        res.sendStatus(204);
    } catch (e) {
        if ([404, 409].includes(e.status)) return res.status(e.status).json({ message: e.message });
        throw e;
    }
}

export async function scheduleShow(req, res) {
    const { screenId, movieId, date, time, price } = req.body || {};
    if (!mongoose.isObjectIdOrHexString(screenId) || typeof movieId !== 'string' ||
        !Number.isFinite(price) || price <= 0) return res.status(400).json({ message: 'Choose a screen, movie and positive price.' });
    let start;
    try { start = parseIndiaCinemaShowDateTime(date, time); } catch { return res.status(400).json({ message: 'Invalid showtime.' }); }
    if (start <= new Date() || getIndiaShowtimeDateKey(start) !== date) return res.status(400).json({ message: 'Choose a valid future showtime.' });
    try {
        const show = await Show.db.transaction(async session => {
            const movie = await Movie.findOneAndUpdate({ _id: movieId, catalog: 'telugu-2026' },
                { $inc: { __v: 1 } }, { session });
            if (!(movie?.runtime > 0)) throw Object.assign(new Error('Choose a catalog movie with a duration.'), { status: 400 });
            const end = new Date(start.getTime() + movie.runtime * 60000);
            const existing = req.params.showId ? await editableShow(req, session) : null;
            // Serialize schedule changes on each screen, including different start times.
            const screen = await Screen.findOneAndUpdate({ _id: screenId, theatre: req.theatre._id },
                { $inc: { scheduleRevision: 1 } }, { session });
            if (!screen) throw Object.assign(new Error('Screen does not belong to this theatre.'), { status: 404 });
            if (await Show.exists({ ...(existing && { _id: { $ne: existing._id } }), screen: screenId, showDateTime: { $lt: end }, endsAt: { $gt: start } }).session(session)) {
                throw Object.assign(new Error('Another movie is playing on this screen at that time.'), { status: 409 });
            }
            const fields = { theatre: req.theatre._id, screen: screenId,
                movie: movieId, showDateTime: start, endsAt: end, showPrice: price, region: 'IN', source: 'local-demo',
                hall: [req.theatre.name, req.theatre.city, screen.name].join(' · ') };
            const show = existing || new Show();
            show.set(fields);
            return show.save({ session });
        });
        res.status(req.params.showId ? 200 : 201).json({ show });
    } catch (e) {
        if ([400,404,409].includes(e.status)) return res.status(e.status).json({ message: e.message });
        if (e.code === 11000) return res.status(409).json({ message: 'This showtime already exists.' });
        throw e;
    }
}

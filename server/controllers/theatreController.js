import mongoose from 'mongoose';
import Theatre from '../models/Theatre.js';

export async function applyForTheatre(req, res) {
    const owner = req.auth().userId;
    const fields = {};
    for (const [key, max] of [['name', 120], ['city', 100], ['address', 300]]) {
        const raw = req.body?.[key];
        if (typeof raw !== 'string' || !raw.trim() || raw.trim().length > max) {
            return res.status(400).json({ message: `Enter a valid theatre ${key} (up to ${max} characters).` });
        }
        fields[key] = raw.trim().replace(/\s+/g, ' ');
    }
    try {
        const theatre = await Theatre.create({ owner, ...fields });
        return res.status(201).json({ theatre });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ message: 'You already submitted this theatre.' });
        throw error;
    }
}

export async function listOwnerTheatres(req, res) {
    const theatres = await Theatre.find({ owner: req.auth().userId }).sort({ createdAt: -1 }).lean();
    res.json({ theatres });
}

export async function listApplications(_req, res) {
    const theatres = await Theatre.find().sort({ createdAt: -1 }).populate('owner', 'name').lean();
    res.json({ theatres });
}

export async function reviewApplication(req, res) {
    const { status } = req.body || {};
    if (!mongoose.isObjectIdOrHexString(req.params.id) || !['approved', 'rejected'].includes(status)) {
        return res.status(400).json({ message: 'Choose an application and a valid decision.' });
    }
    const theatre = await Theatre.findOneAndUpdate({ _id: req.params.id, status: 'pending' },
        { $set: { status, reviewedBy: req.auth().userId, reviewedAt: new Date() } }, { returnDocument: 'after' });
    if (!theatre) return res.status(409).json({ message: 'This application is no longer pending. Refresh to see its status.' });
    res.json({ theatre });
}

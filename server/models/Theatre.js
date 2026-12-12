import mongoose from 'mongoose';

const theatreSchema = new mongoose.Schema({
    owner: { type: String, required: true, ref: 'User' },
    name: { type: String, required: true },
    city: { type: String, required: true },
    address: { type: String, required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    reviewedBy: String,
    reviewedAt: Date,
}, { timestamps: true });
theatreSchema.index({ owner: 1, city: 1, name: 1, address: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });
export default mongoose.model('Theatre', theatreSchema);

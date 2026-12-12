import mongoose from 'mongoose';

const schema = new mongoose.Schema({
    theatre: { type: mongoose.Schema.Types.ObjectId, ref: 'Theatre', required: true },
    name: { type: String, required: true },
    scheduleRevision: { type: Number, default: 0 },
});
schema.index({ theatre: 1, name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });
export default mongoose.model('Screen', schema);

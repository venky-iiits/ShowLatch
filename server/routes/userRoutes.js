import express from 'express';
import { requireAuth } from '@clerk/express';
import {
    createProfile,
    deleteProfile,
    getFavorites,
    getProfiles,
    getUserBookings,
    syncAvatar,
    syncSignedInUser,
    updateFavorite,
    updateProfile,
} from '../controllers/userController.js';

import { applyForTheatre, listOwnerTheatres } from '../controllers/theatreController.js';

import { approvedOwner, ownerSchedule, addScreen, scheduleShow, deleteShow } from '../controllers/ownerShows.js';

const userRouter = express.Router();

userRouter.get('/theatres/:id/schedule', requireAuth(), approvedOwner, ownerSchedule);
userRouter.post('/theatres/:id/screens', requireAuth(), approvedOwner, addScreen);
userRouter.put('/theatres/:id/shows/:showId', requireAuth(), approvedOwner, scheduleShow);
userRouter.delete('/theatres/:id/shows/:showId', requireAuth(), approvedOwner, deleteShow);
userRouter.post('/theatres/:id/shows', requireAuth(), approvedOwner, scheduleShow);
userRouter.get('/theatres', requireAuth(), listOwnerTheatres);
userRouter.post('/theatres', requireAuth(), applyForTheatre);
userRouter.get('/bookings', requireAuth(), getUserBookings)
userRouter.post('/update-favorite', requireAuth(), updateFavorite)
userRouter.get('/favorites', requireAuth(), getFavorites)
userRouter.get('/profiles', requireAuth(), getProfiles)
userRouter.post('/profiles', requireAuth(), createProfile)
userRouter.patch('/profiles/:profileId', requireAuth(), updateProfile)
userRouter.delete('/profiles/:profileId', requireAuth(), deleteProfile)
userRouter.post('/sync', requireAuth(), syncSignedInUser)
userRouter.post('/sync-avatar', requireAuth(), syncAvatar)

export default userRouter;

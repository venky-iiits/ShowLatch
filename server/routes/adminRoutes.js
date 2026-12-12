import express from 'express'
import { protectAdmin } from '../middleware/auth.js';
import {
    getAllBookings,
    getDashboardData,
    getHeroSettings,
    isAdmin,
    getAllShows,
    updateHeroSettings,
    refreshCatalogAction,
    getCatalogRefreshStatusAction,
    randomizeHeroAction,
} from '../controllers/adminController.js';

import { listCatalogMovies, saveCatalogMovie, deleteCatalogMovie } from '../controllers/adminMovies.js';

import { listApplications, reviewApplication } from '../controllers/theatreController.js';

import { theatreStats } from '../controllers/theatreStats.js';

const adminRouter = express.Router();

adminRouter.get('/theatres', protectAdmin, listApplications);
adminRouter.patch('/theatres/:id', protectAdmin, reviewApplication);
adminRouter.get('/theatre-stats', protectAdmin, theatreStats);
adminRouter.delete('/movies/:id', protectAdmin, deleteCatalogMovie);
adminRouter.get('/movies', protectAdmin, listCatalogMovies);
adminRouter.post('/movies', protectAdmin, saveCatalogMovie);
adminRouter.put('/movies/:id', protectAdmin, saveCatalogMovie);

adminRouter.get('/is-admin', protectAdmin,isAdmin)
adminRouter.get('/dashboard', protectAdmin,getDashboardData)
adminRouter.get('/hero', protectAdmin,getHeroSettings)
adminRouter.put('/hero', protectAdmin,updateHeroSettings)
adminRouter.post('/hero/randomize', protectAdmin, randomizeHeroAction)
adminRouter.get('/all-shows', protectAdmin,getAllShows)
adminRouter.get('/all-bookings', protectAdmin,getAllBookings)
adminRouter.post('/catalog/refresh', protectAdmin, refreshCatalogAction)
adminRouter.get('/catalog/refresh/:runId', protectAdmin, getCatalogRefreshStatusAction)

export default adminRouter;


import express from 'express'
import {
    getCinemas,
    getHomeHero,
    getNowPlayingMovies,
    getShow,
    getShows,
    getTmdbMovie,
    getTmdbImage,
    getTmdbHomeNowShowing,
    getTmdbNowPlaying,
    getTmdbPopular,
    getTmdbSimilar,
    getTmdbTrailers,
    postTmdbTrailers,
    getTmdbUpcoming,
    getTmdbVideos,
    importTrendingMovies,
    searchTmdbMovies,
    syncNowPlayingShowsAdmin,
} from '../controllers/showController.js';
import { protectAdmin } from '../middleware/auth.js';
import { customerSchedule } from '../controllers/customerSchedule.js';
const showRouter = express.Router();

showRouter.get('/now-playing',protectAdmin,getNowPlayingMovies)
// Writes movies to the database, so it is a POST: a GET must never change data.
showRouter.post('/import-trending', protectAdmin, importTrendingMovies)
showRouter.post('/sync-now-playing', protectAdmin, syncNowPlayingShowsAdmin)
showRouter.get('/hero', getHomeHero)
showRouter.get('/all',getShows)
showRouter.get('/customer-schedule', customerSchedule);
showRouter.get('/cinemas',getCinemas)
showRouter.get('/tmdb/popular', getTmdbPopular)
showRouter.get('/tmdb/upcoming', getTmdbUpcoming)
showRouter.get('/tmdb/now-playing', getTmdbNowPlaying)
showRouter.get('/tmdb/home-now-showing', getTmdbHomeNowShowing)
showRouter.get('/tmdb/image', getTmdbImage)
showRouter.get('/tmdb/trailers', getTmdbTrailers)
showRouter.post('/tmdb/trailers', express.json({ limit: '8kb' }), postTmdbTrailers)
showRouter.get('/tmdb/search', searchTmdbMovies)
showRouter.get('/tmdb/movie/:movieId/videos', getTmdbVideos)
showRouter.get('/tmdb/movie/:movieId/similar', getTmdbSimilar)
showRouter.get('/tmdb/movie/:movieId', getTmdbMovie)
showRouter.get('/:movieId',getShow)

export default showRouter;

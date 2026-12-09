export const DEMO_MOVIES = [
    {
        _id: 'local-demo-the-lantern-express',
        title: 'The Lantern Express',
        overview: 'A night-train conductor follows a trail of lanterns after the last passenger vanishes between stations.',
        genres: [{ id: 9648, name: 'Mystery' }],
        release_date: '2024-02-16',
        runtime: 103,
    },
    {
        _id: 'local-demo-orbit-of-the-tide',
        title: 'Orbit of the Tide',
        overview: 'A marine engineer races to repair a tidal station as messages from a submerged city interrupt its signal.',
        genres: [{ id: 878, name: 'Science Fiction' }],
        release_date: '2024-06-14',
        runtime: 117,
    },
    {
        _id: 'local-demo-sunday-in-copper',
        title: 'Sunday in Copper',
        overview: 'Two sisters reopen their grandfather’s repair shop for one weekend and discover what their neighbors have been saving.',
        genres: [{ id: 18, name: 'Drama' }],
        release_date: '2024-09-20',
        runtime: 95,
    },
];

export const DEMO_MOVIE_IDS = DEMO_MOVIES.map((movie) => movie._id);

// The demo catalogue uses current Hyderabad theatrical listings as a reference.
// Local ShowLatch showtimes and seats are still demo inventory. The external URLs
// send visitors to the cinema ticketing source for live availability.
export const DEMO_CATALOG_UPDATED_AT = '2026-12-10';

export const DEMO_MOVIES = [
    {
        _id: 'local-demo-vrushakarma',
        title: 'Vrushakarma',
        overview: 'A mythic adventure unfolds in a supernatural world in this Telugu fantasy thriller.',
        genres: [
            { id: 12, name: 'Adventure' },
            { id: 14, name: 'Fantasy' },
            { id: 53, name: 'Thriller' },
        ],
        release_date: '2026-12-04',
        original_language: 'te',
        runtime: 170,
        externalBookingUrl: 'https://in.bookmyshow.com/movies/hyderabad/vrushakarma/ET00472260',
        externalBookingSource: 'BookMyShow',
        externalBookingUpdatedAt: DEMO_CATALOG_UPDATED_AT,
    },
    {
        _id: 'local-demo-alias-rukmini',
        title: 'Alias Rukmini',
        overview: 'Krishna leads a quiet life until a new love and an unexpected secret turn everything he believes upside down.',
        genres: [
            { id: 35, name: 'Comedy' },
            { id: 18, name: 'Drama' },
            { id: 10749, name: 'Romance' },
        ],
        release_date: '2026-12-04',
        original_language: 'te',
        runtime: 140,
        externalBookingUrl: 'https://in.bookmyshow.com/movies/hyderabad/alias-rukmini/ET00526497',
        externalBookingSource: 'BookMyShow',
        externalBookingUpdatedAt: DEMO_CATALOG_UPDATED_AT,
    },
    {
        _id: 'local-demo-maatrubhumi',
        title: 'MaatruBhumi: May War Rest in Peace',
        overview: 'A battlefield commander and the families waiting at home face the human cost of conflict while holding on to the hope of peace.',
        genres: [
            { id: 28, name: 'Action' },
            { id: 18, name: 'Drama' },
            { id: 10752, name: 'War' },
        ],
        release_date: '2026-12-04',
        original_language: 'hi',
        runtime: 154,
        externalBookingUrl: 'https://in.bookmyshow.com/movies/hyderabad/maatrubhumi-may-war-rest-in-peace/ET00452351',
        externalBookingSource: 'BookMyShow',
        externalBookingUpdatedAt: DEMO_CATALOG_UPDATED_AT,
    },
];

export const DEMO_MOVIE_IDS = DEMO_MOVIES.map((movie) => movie._id);

// Keep an older local database usable until the new insert-only seed is run.
// Once any current listings exist, the API stops returning these legacy entries.
export const LEGACY_DEMO_MOVIE_IDS = [
    'local-demo-the-lantern-express',
    'local-demo-orbit-of-the-tide',
    'local-demo-sunday-in-copper',
];

export const ALL_DEMO_MOVIE_IDS = [...DEMO_MOVIE_IDS, ...LEGACY_DEMO_MOVIE_IDS];

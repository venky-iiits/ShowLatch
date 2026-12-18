// Read older settings until the first ShowLatch write. An empty saved list
// or an explicit mute must take precedence over any older value.
export const preferenceKey = (name) => `showlatch_${name}`;

export const readPreference = (storage, name) =>
    storage.getItem(preferenceKey(name)) ?? storage.getItem(`nitro_${name}`);

export const readSoundPreference = () => {
    try {
        return readPreference(localStorage, 'trailer_sound') !== 'off';
    } catch {
        return true;
    }
};

export const writeSoundPreference = (soundOn) => {
    try {
        localStorage.setItem(preferenceKey('trailer_sound'), soundOn ? 'on' : 'off');
    } catch {
        // Blocked storage should not prevent playback.
    }
};

const parseLocation = (location) => {
    if (!location || typeof location !== "object") {
        return undefined;
    }

    const { lat, lng } = location;
    if (
        lat === undefined ||
        lat === null ||
        lat === "" ||
        lng === undefined ||
        lng === null ||
        lng === ""
    ) {
        return undefined;
    }

    const parsedLat = Number(lat);
    const parsedLng = Number(lng);

    if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) {
        return undefined;
    }

    return { lat: parsedLat, lng: parsedLng };
};

module.exports = { parseLocation };


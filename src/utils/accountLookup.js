const User = require("../models/User");
const Barber = require("../models/Barber");
const Admin = require("../models/Admin");

const isEmailRegistered = async (email, { excludeBarberId } = {}) => {
    const barberQuery = excludeBarberId
        ? { email, _id: { $ne: excludeBarberId } }
        : { email };

    const [user, barber, admin] = await Promise.all([
        User.findOne({ email }).select("_id"),
        Barber.findOne(barberQuery).select("_id"),
        Admin.findOne({ email }).select("_id")
    ]);

    return Boolean(user || barber || admin);
};

module.exports = { isEmailRegistered };


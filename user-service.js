const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

let User;

// SCHEMA
let userSchema = new mongoose.Schema({
    userName: {
        type: String,
        unique: true
    },
    password: String,
    favourites: [String]   // STRING is correct for your version of assignment
});

// ------------------------------
// CONNECT TO MONGODB
// ------------------------------
module.exports.connect = function (connectionString) {
    return new Promise((resolve, reject) => {
        mongoose.connect(connectionString)
            .then(() => {
                console.log("DB ready");
                User = mongoose.model("users", userSchema);
                resolve();
            })
            .catch(err => {
                reject("Unable to connect to MongoDB: " + err);
            });
    });
};

// ------------------------------
// REGISTER USER
// ------------------------------
module.exports.registerUser = function (userData) {
    return new Promise((resolve, reject) => {

        if (userData.password !== userData.password2) {
            return reject("Passwords do not match");
        }

        bcrypt.hash(userData.password, 10)
            .then(hash => {
                let newUser = new User({
                    userName: userData.userName,
                    password: hash,
                    favourites: []
                });

                return newUser.save();
            })
            .then(() => resolve("User " + userData.userName + " successfully registered"))
            .catch(err => {
                if (err.code === 11000) reject("User Name already taken");
                else reject("There was an error creating the user: " + err);
            });
    });
};

// ------------------------------
// CHECK USER LOGIN
// ------------------------------
module.exports.checkUser = function (userData) {
    return new Promise((resolve, reject) => {

        User.findOne({ userName: userData.userName }).exec()
            .then(user => {
                if (!user) return reject("Unable to find user " + userData.userName);

                bcrypt.compare(userData.password, user.password)
                    .then(match => {
                        if (match) resolve(user);
                        else reject("Incorrect password for user " + userData.userName);
                    });
            })
            .catch(() => reject("Unable to find user " + userData.userName));
    });
};

// ------------------------------
// FAVOURITES
// ------------------------------
module.exports.getFavourites = function (id) {
    return User.findById(id).then(user => user.favourites);
};

module.exports.addFavourite = function (id, favId) {
    return User.findByIdAndUpdate(
        id,
        { $addToSet: { favourites: favId } },
        { new: true }
    ).then(user => user.favourites);
};

module.exports.removeFavourite = function (id, favId) {
    return User.findByIdAndUpdate(
        id,
        { $pull: { favourites: favId } },
        { new: true }
    ).then(user => user.favourites);
};

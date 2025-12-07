require('dotenv').config();
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const passport = require('passport');
const passportJWT = require('passport-jwt');
const userService = require('./user-service');

const app = express();
app.use(cors());
app.use(express.json());

// ------------------------------
// Passport JWT Strategy
// ------------------------------
const ExtractJwt = passportJWT.ExtractJwt;
const JwtStrategy = passportJWT.Strategy;

const jwtOptions = {
    jwtFromRequest: ExtractJwt.fromAuthHeaderWithScheme("JWT"),
    secretOrKey: process.env.JWT_SECRET
};


passport.use(
    new JwtStrategy(jwtOptions, (jwt_payload, done) => {
        if (jwt_payload) return done(null, jwt_payload);
        else return done(null, false);
    })
);

app.use(passport.initialize());
const auth = passport.authenticate("jwt", { session: false });

// ------------------------------
// REGISTER
// ------------------------------
app.post("/api/user/register", async (req, res) => {
    try {
        const msg = await userService.registerUser(req.body);
        res.json({ message: msg });
    } catch (err) {
        res.status(422).json({ message: String(err) });
    }
});

// ------------------------------
// LOGIN
// ------------------------------
app.post("/api/user/login", async (req, res) => {
    try {
        const user = await userService.checkUser(req.body);

        const payload = {
            _id: user._id,
            userName: user.userName
        };

        const token = jwt.sign(payload, process.env.JWT_SECRET);

        res.json({ message: "login successful", token });
    } catch (err) {
        res.status(422).json({ message: String(err) });
    }
});

// ------------------------------
// PROTECTED ROUTES
// ------------------------------
app.get("/api/user/favourites", auth, async (req, res) => {
    try {
        const data = await userService.getFavourites(req.user._id);
        res.json(data);
    } catch (err) {
        res.status(422).json({ error: String(err) });
    }
});

app.put("/api/user/favourites/:id", auth, async (req, res) => {
    try {
        const data = await userService.addFavourite(req.user._id, req.params.id);
        res.json(data);
    } catch (err) {
        res.status(422).json({ error: String(err) });
    }
});

app.delete("/api/user/favourites/:id", auth, async (req, res) => {
    try {
        const data = await userService.removeFavourite(req.user._id, req.params.id);
        res.json(data);
    } catch (err) {
        res.status(422).json({ error: String(err) });
    }
});

// ------------------------------
// CONNECT + START SERVER
// ------------------------------
console.log(process.env.MONGO_URL);

userService.connect(process.env.MONGO_URL)
    .then(() => {
        const port = process.env.PORT || 8080;
        app.listen(port, () => console.log(`API listening on: ${port}`));
    })
    .catch((err) => {
        console.log("Unable to start server: " + err);
    });

module.exports = app;

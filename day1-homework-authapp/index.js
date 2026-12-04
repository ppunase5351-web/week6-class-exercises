const express = require('express');
const app = express();
const passport = require('passport');
const bodyParser = require('body-parser');
const connectEnsureLogin = require('connect-ensure-login');

/* MONGOOSE SETUP */
const mongoose = require('mongoose');
const passportLocalMongoose = require('passport-local-mongoose');

mongoose.connect('mongodb://127.0.0.1/MyDatabase')
    .then(() => console.log('MongoDB connected'))
    .catch(err => console.error('MongoDB connection error:', err));

const Schema = mongoose.Schema;
const UserDetail = new Schema({
    username: String,
    password: String
});
UserDetail.plugin(passportLocalMongoose);
const UserDetails = mongoose.model('userInfo', UserDetail, 'userInfo');

/* MIDDLEWARE (order matters: session BEFORE passport) */
app.use('/css', express.static(__dirname + '/css'));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(require('express-session')({
    secret: 'secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false,
        maxAge: 60 * 1000   // 60 seconds
    }
}));

app.use(passport.initialize());
app.use(passport.session());

/* PASSPORT LOCAL AUTHENTICATION */
passport.use(UserDetails.createStrategy());
passport.serializeUser(UserDetails.serializeUser());
passport.deserializeUser(UserDetails.deserializeUser());

/* ROUTES */
app.post('/login', (req, res, next) => {
    passport.authenticate('local', (err, user, info) => {
        if (err) {
            return next(err);
        }
        if (!user) {
            const msg = (info && info.message) || 'Login failed';
            return res.redirect('/login?info=' + encodeURIComponent(msg));
        }
        req.logIn(user, function (err) {
            if (err) {
                return next(err);
            }
            return res.redirect('/');
        });
    })(req, res, next);
});

app.get('/login', (req, res) =>
    res.sendFile('views/login.html', { root: __dirname })
);

app.get('/',
    connectEnsureLogin.ensureLoggedIn(),
    (req, res) => res.sendFile('views/index.html', { root: __dirname })
);

app.get('/private',
    connectEnsureLogin.ensureLoggedIn(),
    (req, res) => res.sendFile('views/private.html', { root: __dirname })
);

app.get('/user',
    connectEnsureLogin.ensureLoggedIn(),
    (req, res) => res.send({ user: req.user })
);

app.get('/logout', (req, res, next) => {
    req.logout(function (err) {                 // Passport 0.6+ needs a callback
        if (err) { return next(err); }
        req.session.destroy(function (err) {    // delete session on the server
            if (err) { return next(err); }
            res.clearCookie('connect.sid');     // delete cookie in the browser
            res.redirect('/login');
        });
    });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log('App listening on port ' + port));

/* REGISTER SOME USERS */

// UserDetails.register({username:'paul', active: false}, 'paul');
// UserDetails.register({username:'joy', active: false}, 'joy');
// UserDetails.register({username:'ray', active: false}, 'ray');
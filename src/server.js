require('dotenv').config();
const express = require('express');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const path = require('path');

const app = express();
const PORT = process.env.PORT || 9778;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use('/imagenes', express.static(path.join(__dirname, '../imagenes')));

// Session + persistencia en SQLite
app.use(session({
  store: new SQLiteStore({ db: 'sessions.sqlite', dir: './data' }),
  secret: process.env.SESSION_SECRET || 'secret',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 * 30 } // 30 días
}));

app.use(passport.initialize());
app.use(passport.session());

// Passport: serializar usuario en sesión
passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((obj, done) => done(null, obj));

passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: process.env.GOOGLE_CALLBACK_URL
},
(accessToken, refreshToken, profile, done) => {
  // Aquí se podría guardar usuario en BD si hiciera falta
  return done(null, { id: profile.id, displayName: profile.displayName, emails: profile.emails });
}));

// Rutas
app.get('/', (req, res) => {
  res.render('index', { user: req.user });
});

// Iniciar auth
app.get('/auth/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

// Callback
app.get('/auth/google/callback',
  passport.authenticate('google', { failureRedirect: '/' }),
  (req, res) => {
    res.redirect('/profile');
  }
);

// Perfil protegido comprueba que el usuario este autenticado, si no le redirige
app.get('/profile', ensureAuth, (req, res) => {
  res.render('profile', { user: req.user });
});

// Cerrar sesión
app.get('/logout', (req, res) => {
  req.logout(() => {
    res.redirect('/');
  });
});

function ensureAuth(req, res, next) {
  if (req.isAuthenticated && req.isAuthenticated()) return next();
  res.redirect('/');
}

app.listen(PORT, () => console.log(`App listening on http://localhost:${PORT}`));

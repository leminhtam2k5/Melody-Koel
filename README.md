# Melody — Personal Music Library

A small Koel-inspired music streaming web app built for a Java Advanced Programming project.

## Stack
- Java 17, Jakarta Servlet 6 and JSP
- HTML, CSS and vanilla JavaScript
- MySQL / MariaDB through XAMPP
- Maven WAR project, designed for Apache Tomcat 10.1
- NetBeans 29

## Features
- Register, log in and log out
- Browse and search songs by title, artist, album or genre
- Music player: play/pause, previous/next, seek, volume, shuffle and repeat
- Like / unlike songs
- Create playlists, add songs and remove songs
- Admin catalog: edit, hide, restore and review artist submissions
- Responsive dark interface with lavender accents

## 1. Start the database with XAMPP
1. Open **XAMPP Control Panel**.
2. Start **MySQL**. Apache is optional; it is only needed if you want to open phpMyAdmin.
3. Open http://localhost/phpmyadmin.
4. Select **Import**, choose database/melody_koel_db.sql, then click **Import**.
5. The script creates a separate database named **melody_koel_db**; it does not overwrite the older **melody_db**.

Default connection: jdbc:mysql://localhost:3306/melody_koel_db, user root, empty password. Change the values in DB.java or set MELODY_DB_URL, MELODY_DB_USER, and MELODY_DB_PASSWORD if your XAMPP configuration is different.

## 2. Open in NetBeans
1. Open NetBeans 29.
2. Choose **File → Open Project**.
3. Select this folder: C:\Users\ADMIN\Downloads\Melody-Koel.
4. Wait for Maven dependencies to finish downloading.
5. Use **Clean and Build** to create target/MelodyKoel.war.

This is a Maven web application. If NetBeans asks for a server, register your Apache Tomcat 10.1 installation.

## 3. Run
The included Start-Melody.bat builds the WAR, copies it into the local Tomcat 10.1.57 webapps folder, starts Tomcat and opens the app.

Open: http://localhost:8080/MelodyKoel/

If you use a different Tomcat folder, edit TOMCAT_HOME inside Start-Melody.bat.

## Demo administrator
- Email: admin@melody.local
- Password: admin123 (original fresh database seed; existing local demo accounts may have a different password)

## Additional local-demo artist accounts
After importing `database/upgrade_follow_artist.sql`, use `ARTISTTEST1` through `ARTISTTEST36` (or the corresponding `artisttestN@melody.local` email) with password `123123`. These shared demo credentials are for local coursework only, not production.

After `database/catalog-expansion.sql`, run `database/upgrade_artist_profiles.sql` to consolidate the seeded tracks into one local demo profile per credited artist. ARTISTTEST1 = Josh Woodward, ARTISTTEST3 = Amarent, ARTISTTEST5 = Quantum Jazz, ARTISTTEST6 = Jahzzar; ARTISTTEST37 = M83 (Demo, legacy sample). All use `123123`; the other numbered accounts remain valid but no longer own the consolidated tracks. Music credits and song IDs remain unchanged. These are demo publisher profiles, not official accounts of the real artists.

The suspended-account login page shows the project support email `23T1020465@husc.edu.vn`. The optional server environment variable `MELODY_SUPPORT_EMAIL` can override it.

You can create a normal user through **Sign up**. Artists submit tracks for admin review; admins manage the existing catalog. The seed catalog includes 36 original Creative Commons recordings by four independent artists, with local MP3 files and editorial album covers. The music files live in catalog-media/ and are installed by Install-Catalog-Media.bat (also called by Start-Melody.bat). Source, license and attribution are listed in AUDIO-CREDITS.md and Music credits in the application. Existing demo samples are archived without deleting user data.

## Database tables
users, songs, playlists, playlist_songs, favorites.

## Reference
The interface and feature scope take inspiration from https://github.com/koel/koel, an open-source personal music streaming project. This is an independent Java implementation for a course project, not a port of Koel's Laravel/Vue source code.

### Demo engagement (optional)
After importing the catalog and consolidating demo artist profiles, import `database/seed_demo_engagement.sql` to simulate play and like totals for the four seeded independent artists. The actual play_count and favorites rows remain intact. Home shows Top 10; /charts shows Top 30. Displayed totals add demo counters to real activity, and the interface labels included demo activity. To clear the simulation, set songs.demo_play_count and songs.demo_like_count to 0; never delete real favorites or play_count.

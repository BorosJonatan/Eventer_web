-regisztráció (email, jelszó [SHA256], felhasználónév, születési dátum)
-belépés
-kijelentkezés
POST /auth/signin
POST /auth/login
DELETE /auth/logout
GET /users
GET /users/:id
-------------------------------------------------

GET /sessions/current
------------------------------------------------

-események keresése
-események létrehozása (név, idő, leírás, létszám, helyszín, kép)
-események szerkesztése
-események törlése
-esemény jelentkezés
-esemény kijelentkezés
POST /events
PUT /events/:id
GET /events ?(q=; date=;)
GET /events/:id
DELETE /events/:id
POST /events/:id/user/:userId
DELETE /events/:id/user/:userId
-------------------------------------------------

-programok hozzáadása (név, idő, hol, leírás)
-programok szerkesztése
-programok törlése
POST /programs
GET /events/:id/programs
GET /programs/:id
PUT /programs/:id
DELETE /programs/:id
-------------------------------------------------

-feladatok hozzáadása
-feladatok szerkesztése (csoportonként)
-feladatok törlése
POST /tasks
GET /events/:id/tasks
GET /users/:id/tasks
GET /groups/:id/tasks
GET /tasks/:id
PUT /tasks/:id
DELETE /tasks/:id
-------------------------------------------------

-munkacsoportok létrehozása
-munkacsoportokhoz hozzáadás
-munkacsoportok szerkesztése
-munkacsoportok törlése
POST /groups
PUT /groups/:id
GET /events/:id/groups
GET /users/:id/groups
DELETE /groups/:id
-------------------------------------------------

-közlemények létrehozása (név?, leírás, kinek)
-közlemények szerkesztése
-közlemények törlése
POST /announcements
GET /events/:id/announcements
GET /users/:id/announcements
GET /groups/:id/announcements
GET /announcements/:id
PUT /announcements/:id
DELETE /announcements/:id

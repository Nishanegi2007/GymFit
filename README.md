# GymFit

GymFit is a role-based gym membership and workout tracker. The backend is an Express and MongoDB API with bcrypt password hashing and JWT authentication. The frontend is a React app built with Vite.

## Screenshots

### Landing page

![GymFit landing page](docs/images/landing.png)

### Admin workspace

| Member and trainer overview | Membership plan management |
| --- | --- |
| ![Admin users and trainer assignments](docs/images/admin-users.png) | ![Admin plan management](docs/images/admin-plans.png) |

| Subscription overview | Trainer subscription roster |
| --- | --- |
| ![Admin subscriptions](docs/images/admin-subscriptions.png) | ![Trainer subscription roster](docs/images/trainer-subscriptions.png) |

### Trainer workspace

![Assigning workout routines](docs/images/trainer-routines.png)

### Member workspace

| Dashboard | Memberships |
| --- | --- |
| ![Member dashboard](docs/images/member-dashboard.png) | ![Member subscriptions](docs/images/member-subscriptions.png) |

| Assigned routines | Workout logging and history |
| --- | --- |
| ![Member routines](docs/images/member-routines.png) | ![Member workout log](docs/images/member-workout-log.png) |

## Requirements

- Node.js 20 or newer and npm
- MongoDB, running locally or available through a hosted connection string

## Local setup

1. Install the root dependencies and both app packages:

   ```sh
   npm install
   npm install --prefix backend
   npm install --prefix frontend
   ```

2. Create `backend/.env` from `backend/.env.example` and set a MongoDB URI and unique, long JWT secrets. Keep `.env` out of source control. For a local MongoDB instance, use the example URI supplied in `.env.example`.

3. Start the API and frontend together from the repository root:

   ```sh
   npm run dev
   ```

4. Open [http://localhost:5173](http://localhost:5173). The API listens on port 5000 by default. Set `VITE_API_URL` in the frontend environment if the API is hosted at a different URL.

To create a production frontend build, run `npm run build` from the root. To run only one service, use `npm run dev --prefix backend` or `npm run dev --prefix frontend`.

## Accounts and roles

Public registration supports member and trainer accounts. The admin role cannot be selected during public registration. This repository does not include a seeded admin account or a default admin password, so credentials supplied separately are not guaranteed to exist or work.

Create an administrator through a trusted, private provisioning process that stores a bcrypt hash in MongoDB; do not put plaintext passwords in this README, source code, screenshots, or committed environment files. You can also have an existing administrator create member or trainer users from the admin workspace. Sign-in requires selecting the account's actual role.

## Features

- **Members:** view the dashboard and assigned routines, choose or upgrade membership plans, and log workouts and body measurements.
- **Trainers:** manage assigned members, assign routines, and review member activity and progress.
- **Admins:** manage plans and users, assign trainers, and review subscriptions and reports.
- **API:** JSON endpoints under `/api` for authentication, users, plans, subscriptions, routines, workouts, and reports. Protected endpoints use `Authorization: Bearer <accessToken>`.

Profile image upload requires Cloudinary configuration. Fee checkout requires Stripe keys. Configure those integrations before using those features.

## API testing

Import `postman/GymFit.postman_collection.json` into Postman. Set its `baseUrl` to `http://localhost:5000/api` and provide a token after logging in. The collection includes registration, login, protected profile, plan, subscription, routine, workout, and report requests.

## Project layout

- `backend/src/models`, `controllers`, `routes`, `middleware`, and `config`: API implementation
- `frontend/src`: React application
- `postman`: API request collection
- `docs/images`: screenshots shown above

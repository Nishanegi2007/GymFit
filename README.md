# GymFit

GymFit is a role-based gym membership and workout tracker. The API uses Express, Mongoose, bcrypt and JWT; the client uses React, React Router, Context and Fetch.

## Setup

1. Install Node.js 20+ and MongoDB (local or hosted).
2. Review `backend/.env` (local development defaults are provided) and set `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `CLIENT_ORIGIN` for your environment. Never commit `.env`.
3. From the project root run `npm install`, `npm install --prefix backend`, and `npm install --prefix frontend`.
4. Run `npm run dev` and open `http://localhost:5173`.

Registration allows users to choose member or trainer. Sign-in includes member, trainer, and admin choices, and the API verifies the selection against the account’s stored role. Admin accounts must be created through a trusted admin process; public registration cannot assign the admin role.

## API

API prefix: `/api`. Routes include `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/plans`, `/subscriptions`, `/routines`, `/workouts`, and `/reports`. Authenticated routes use `Authorization: Bearer <accessToken>`. Admin reports and expiring memberships require the admin role; routine assignment requires trainer or admin.

The Postman collection is `postman/GymFit.postman_collection.json`; set `baseUrl` and `token` variables. It covers registration, login, protected profile, plan CRUD, subscription, routine assignment, workout logging, and reports.

## Dashboard features

The primary dashboard navigation is Dashboard, Plan, Subscription, Routine, and WorkoutLog for every role. Profile is in the account menu beside the signed-in user. Members can log daily workouts/body measurements, view their trainer's routines, and choose or upgrade a membership. Trainers can manage at most three assigned members, give each member a separate routine, and view that member's workout logs and progress report. Admins can view trainer/member records and member subscriptions, and assign trainers (up to three members per trainer). Profile image upload needs Cloudinary credentials; fee checkout needs Stripe keys. Without those optional credentials, the corresponding APIs return a configuration message.

Feature API groups include `/users`, `/dashboard`, `/attendance`, `/exercises`, `/diets`, and `/fees`. Member self-attendance closes at `GYM_ATTENDANCE_DEADLINE` (server local time, default `09:00`).

## Main design

Backend MVC modules live in `backend/src/{models,controllers,routes,middleware,config}`. Mongoose references connect subscriptions to users/plans, routines to trainers/members, and workout logs to members. The member progress and plan revenue reports use aggregation pipelines. Email, active subscription, and workout date indexes support common lookup paths.

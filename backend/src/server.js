import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';

const port = process.env.PORT || 5000;
if (!process.env.MONGODB_URI || !process.env.JWT_ACCESS_SECRET || !process.env.JWT_REFRESH_SECRET) {
  throw new Error('MONGODB_URI, JWT_ACCESS_SECRET, and JWT_REFRESH_SECRET must be configured');
}
await connectDB();
app.listen(port, () => console.log(`GymFit API listening on ${port}`));

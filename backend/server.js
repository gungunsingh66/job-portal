import "dotenv/config";

import { validateEnv } from "./config/env.js";
import connectDB from "./config/db.js";
import { createApp } from "./app.js";

const env = validateEnv(process.env);

connectDB();

const app = createApp(env);

const PORT = env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

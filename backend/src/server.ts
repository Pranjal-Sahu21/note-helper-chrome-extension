import { app } from "./app";
import { env } from "./config/env";

const PORT = env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 PageGist Backend server running on http://localhost:${PORT}`);
  console.log(`🏥 Health check endpoint: http://localhost:${PORT}/api/health`);
});

import { app } from "./api";

// Worker assets serve the frontend. The container only receives API requests.
app.listen(3000, "0.0.0.0");

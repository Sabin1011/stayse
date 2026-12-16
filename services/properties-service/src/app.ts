import { HttpStatus } from "./shared/http-status.enum.js";
import express from "express";

import hostApplicationRoutes from "./presentation/routes/host-application.routes.js";

import adminHostApplicationRoutes from "./presentation/routes/admin-host-application.routes.js";
import adminDashboardRoutes from "./presentation/routes/admin-dashboard.routes.js";

import { errorHandler } from "./presentation/middleware/error-handler.middleware.js";

import propertyRoutes from "./presentation/routes/property.routes.js";

import adminPropertyRoutes from "./presentation/routes/admin-property.routes.js";

import favoriteRoutes from "./presentation/routes/favorite.routes.js";
import publicPropertyRoutes from "./presentation/routes/public-property.routes.js";

const app = express();

app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(HttpStatus.OK).json({
    service: "properties-service",
    status: "healthy",
  });
});

// Host application routes
app.use("/host-applications", hostApplicationRoutes);

// Admin host application routes
app.use("/admin/host-applications", adminHostApplicationRoutes);
app.use("/admin/dashboard", adminDashboardRoutes);

app.use("/properties/public", publicPropertyRoutes);

app.use("/properties/favorites", favoriteRoutes);
app.use("/properties", propertyRoutes);

app.use("/admin/properties", adminPropertyRoutes);


// Centralized error handler — MUST be registered after all routes
app.use(errorHandler);

export default app;

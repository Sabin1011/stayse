import { createBrowserRouter } from "react-router-dom";

import RouteErrorPage from "../../components/feedback/RouteErrorPage";

// Authentication and authorization guards
import ProtectedRoute from "./ProtectedRoute";
import GuestRoute from "./GuestRoute";
import RoleBasedRoute from "./RoleBasedRoute";

// Layouts
import SiteLayout from "../../components/layout/SiteLayout";
import HostLayout from "../../features/host/layout/HostLayout";
import AdminLayout from "../../features/admin/layout/AdminLayout";

import {
  RegisterPage,
  VerifyEmailPage,
  LoginPage,
  ForgotPasswordPage,
  VerifyResetOtpPage,
  ResetPasswordPage,
  FavoritesPage,
  HomePage,
  SearchResultsPage,
  StayDetailsPage,
  ProfilePage,
  EditProfilePage,
  ChangePasswordPage,
  ChangeEmailPage,
  HostApplicationPage,
  HostDashboardPage,
  HostCustomersPage,
  HostPropertiesPage,
  HostPropertyFormPage,
  HostBookingsPage,
  HostBookingDetailsPage,
  AdminDashboardPage,
  AdminUsersPage,
  AdminUserDetailsPage,
  AdminHostApplicationsPage,
  AdminHostApplicationDetailsPage,
  AdminPropertiesPage,
  AdminPropertyDetailsPage,
  BookingCheckoutPage,
  MyTripsPage,
  TripDetailsPage,
} from "./lazyPages";

export const router = createBrowserRouter([
{
  errorElement: <RouteErrorPage />,
  children: [

  // Public routes

    {
      element: <GuestRoute />,
      children: [
        {
          path: "/register",
          element: <RegisterPage />,
        },
        {
          path: "/verify-email",
          element: <VerifyEmailPage />,
        },
        {
          path: "/login",
          element: <LoginPage />,
        },
      ],
    },


    {
      element: <SiteLayout />,
      children: [
        { path: "/", element: <HomePage /> },
        { path: "/search", element: <SearchResultsPage /> },
        { path: "/stays/:propertyId", element: <StayDetailsPage /> },
      ],
    },

      // Authenticated routes
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <SiteLayout />,
            children: [
              { path: "/favorites", element: <FavoritesPage /> },
              { path: "/account/profile", element: <ProfilePage /> },
              { path: "/account/profile/edit", element: <EditProfilePage /> },
              { path: "/account/change-password", element: <ChangePasswordPage /> },
              { path: "/account/profile/change-email", element: <ChangeEmailPage /> },
              {
                element: <RoleBasedRoute allowedRoles={["guest"]} />,
                children: [
                  { path: "/host-application", element: <HostApplicationPage /> },
                  { path: "/checkout", element: <BookingCheckoutPage /> },
                  { path: "/trips", element: <MyTripsPage /> },
                  { path: "/trips/:bookingId", element: <TripDetailsPage /> },
                ],
              },
            ],
          },

          // Host routes
          {
            element: <RoleBasedRoute allowedRoles={["host"]} />,
            children: [
              {
                element: <HostLayout />,
                children: [
                  {
                    path: "/host/dashboard",
                    element: <HostDashboardPage />,
                  },
                  { path: "/host/customers", element: <HostCustomersPage /> },
                  {
                    path: "/host/application",
                    element: <HostApplicationPage />,
                  },
                  {
                    path: "/host/properties",
                    element: <HostPropertiesPage />,
                  },
                  {
                    path: "/host/properties/new",
                    element: <HostPropertyFormPage />,
                  },
                  {
                    path: "/host/properties/:propertyId/edit",
                    element: <HostPropertyFormPage />,
                  },
                  {
                    path: "/host/bookings",
                    element: <HostBookingsPage />,
                  },
                  {
                    path: "/host/bookings/:bookingId",
                    element: <HostBookingDetailsPage />,
                  },
                ],
              },
            ],
          },

          // Admin routes
          {
            element: <RoleBasedRoute allowedRoles={["admin"]} />,
            children: [
              {
                element: <AdminLayout />,
                children: [
                  {
                    path: "/admin/users",
                    element: <AdminUsersPage />,
                  },
                  {
                    path: "/admin/users/:userId",
                    element: <AdminUserDetailsPage />,
                  },
                  {
                    path: "/admin/dashboard",
                    element: <AdminDashboardPage />,
                  },
                  {
                    path: "/admin/host-applications",
                    element: <AdminHostApplicationsPage />,
                  },
                  {
                    path: "/admin/host-applications/:applicationId",
                    element: <AdminHostApplicationDetailsPage />,
                  },
                  {
                    path: "/admin/properties",
                    element: <AdminPropertiesPage />,
                  },
                  {
                    path: "/admin/properties/:propertyId",
                    element: <AdminPropertyDetailsPage />,
                  },

                ],
              },
            ],
          },


        ],
      },
      {
        path: "/forgot-password",
        element: <ForgotPasswordPage />,
      },
      {
        path: "/verify-reset-otp",
        element: <VerifyResetOtpPage />,
      },
      {
        path: "/reset-password",
        element: <ResetPasswordPage />,
      },
    ],
  },
]);
  